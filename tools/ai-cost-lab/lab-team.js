import { actionButton, kpi, numberField, segmentedControl, sourceLink, switchField } from './controls.js';
import { MONTHS_PER_YEAR } from './cost-engine.js';
import { html } from './dom.js';
import { formatDate, formatList, formatMoney, formatTotal } from './format.js';
import { explanation, labHeader, labNumber } from './lab-parts.js';
import { sourceMark } from './marks.js';
import { calculateTeam, findSeatPrice, resizeTeam, splitTeamUsage } from './team.js';
import { hasAnnualBilling, hasMonthlyBilling, TEAM_PLANS } from './team-plans.js';

const API_LABELS = { Anthropic: 'Anthropic API', OpenAI: 'OpenAI API', other: 'Other API' };
const UNCHANGED_LIMIT = 0.005;
const PERCENT = 100;

export function teamLab({ team }, drafts) {
  const result = calculateTeam(team);
  const hasCosts = team.plans.length > 0 || result.apiCost > 0;
  const available = TEAM_PLANS.filter(({ id }) => !team.plans.some(({ planId }) => planId === id));
  return html`${labHeader('team', 'What would AI tools cost your team?', 'Team plans have seat minimums and shared credits. Add plans to see the real monthly bill.')}
  <div class="lab-layout">
    <form class="inputs" id="team-inputs">
      ${labNumber(drafts, 'team', 'developers', 'Developers', team.developers, 'developers', { unit: 'developers' })}
      <fieldset class="option-list" id="team-api"><legend>API spending a month</legend>${Object.entries(API_LABELS).map(([provider, label]) => numberField({ id: `team-api-${provider}`, field: 'team-api', target: provider, label, value: team.apiSpending[provider], limit: 'charges', draft: drafts.get(`team-api-${provider}`), prefix: '$', isRow: true }))}</fieldset>
      ${result.apiCost > 0 ? html`<fieldset class="option-list" id="team-usage"><legend>Who uses the API</legend>
        ${numberField({ id: 'team-heavyDevelopers', field: 'team', target: 'heavyDevelopers', label: 'Heavy users', value: team.heavyDevelopers, limit: 'seats', draft: drafts.get('team-heavyDevelopers'), isRow: true })}
        ${numberField({ id: 'team-heavySharePercent', field: 'team', target: 'heavySharePercent', label: 'Their share of the cost', value: team.heavySharePercent, limit: 'percent', draft: drafts.get('team-heavySharePercent'), suffix: '%', isRow: true })}</fieldset>` : null}
    </form>
    <div class="output" id="team-output">
      ${hasCosts ? teamFigures(team, result) : html`<section class="empty-state" id="team-empty"><h2>Add a team plan to start</h2><p>Personal plans belong to one person, so this lab does not share them between people.</p></section>`}
      ${available.length ? html`<div class="templates" id="team-plans"><p>Add a team plan</p><ul>${available.map(({ id, name }) => html`<li>${actionButton({ id: `add-team-${id}`, action: 'add-team-plan', target: id, label: name, style: 'chip', iconName: 'add' })}</li>`)}</ul></div>` : null}
      ${result.plans.map((plan) => teamPlanPanel(team, plan, drafts))}
      ${result.credits.length ? creditPanel(result.credits) : null}
      ${result.apiCost > 0 ? usagePanel(team, result.apiCost) : null}
      ${explanation('team-explanation', 'Uses public list prices before tax. Your contract can differ.', [
        { term: 'Seat minimum', text: 'If you need fewer seats than the minimum, the missing seats are added at the cheapest seat price.' },
        { term: 'Sharing', text: 'Each named seat is for one person. Only credits that the provider documents as pooled are shared here.' },
        { term: 'Credits', text: 'Reduce API spending with the same provider, up to the cap, and only after you say they are claimed.' },
        { term: 'Heavy users', text: 'Your own assumption. It splits the API cost and does not change the total.' }])}</div>
  </div>`;
}

function teamFigures(team, result) {
  const larger = calculateTeam(resizeTeam(team, team.developers + 1));
  const smaller = team.developers > 1 ? calculateTeam(resizeTeam(team, team.developers - 1)) : null;
  const describeChange = (changed) => {
    if (changed.isLowerBound || result.isLowerBound) return 'Needs every price';
    const difference = changed.monthly - result.monthly;
    return Math.abs(difference) < UNCHANGED_LIMIT ? 'No change' : `${formatMoney(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'}`;
  };
  return html`<dl class="figures" id="team-figures">
      ${kpi({ id: 'team-month', label: 'The team, a month', text: formatTotal(result.monthly, result.isLowerBound), size: 'large', detail: result.isLowerBound ? 'A price is missing' : 'Before tax' })}
      ${kpi({ id: 'team-year', label: 'A year', text: formatTotal(result.monthly * MONTHS_PER_YEAR, result.isLowerBound), detail: 'At the same size' })}
      ${kpi({ id: 'team-person', label: 'Average a developer', text: formatTotal(result.perDeveloper, result.isLowerBound), detail: 'A month' })}</dl>
    <section class="panel" id="team-size"><h2>If the team changes</h2><table><caption class="visually-hidden">Cost when one developer joins or leaves</caption><tbody>
      <tr><th scope="row">One more developer</th><td class="amount">${describeChange(larger)}</td></tr>
      ${smaller ? html`<tr><th scope="row">One fewer developer</th><td class="amount">${describeChange(smaller)}</td></tr>` : null}</tbody></table>
      <p class="hint">Changes the first seat type of every plan. API spending stays the same.</p></section>`;
}

function teamPlanPanel(team, { entry, plan, usedSeats, billedSeats, monthly, missingSeats, isOverMaximum, unusedSeats, credit }, drafts) {
  const hasChoice = hasMonthlyBilling(plan) && hasAnnualBilling(plan);
  const unpricedSeats = plan.flatPrice === null ? plan.seats.filter((seat) => findSeatPrice(seat, entry.billing) === null) : [];
  return html`<section class="panel team-plan" id="team-plan-${plan.id}"><div class="panel-header"><div class="team-plan-name">${sourceMark(plan.productId)}<h2>${plan.name}</h2></div>
      <strong class="amount">${monthly === null ? 'Unknown' : `${formatMoney(monthly)} a month`}</strong></div>
    ${hasChoice ? segmentedControl({ id: `team-billing-${plan.id}`, field: 'team-billing', target: plan.id, legend: `Billing for ${plan.name}`, isLegendHidden: true, options: [{ value: 'monthly', label: 'Billed monthly' }, { value: 'annual', label: 'Billed yearly' }], selected: entry.billing }) : null}
    <div class="seat-fields">${plan.seats.map((seat) => numberField({ id: `seats-${plan.id}-${seat.id}`, field: 'team-seats', target: `${plan.id}:${seat.id}`, label: describeSeat(plan, seat, findSeatPrice(seat, entry.billing)), value: entry.seats[seat.id], limit: 'seats', draft: drafts.get(`seats-${plan.id}-${seat.id}`), isRow: true }))}
      ${unpricedSeats.map(({ id, name }) => numberField({ id: `seat-price-${plan.id}-${id}`, field: 'team-price', target: `${plan.id}:${id}`, label: `Your price for a ${name} seat`, value: entry.seatPrices[id] ?? null, limit: 'price', draft: drafts.get(`seat-price-${plan.id}-${id}`), prefix: '$', placeholder: 'Unknown', isRow: true }))}</div>
    ${isOverMaximum ? html`<p class="warning-text">This plan allows up to ${plan.maximumSeats} people.</p>` : null}
    ${missingSeats.length ? html`<p class="hint">The ${formatList(missingSeats)} seat has no public price for this billing period, so this plan is not in the total. Enter your price to include it.</p>` : null}
    ${unusedSeats > 0 ? html`<p class="hint">You pay for ${billedSeats} seats because that is the minimum. ${unusedSeats} ${unusedSeats === 1 ? 'seat is' : 'seats are'} not used.</p>` : null}
    ${usedSeats > team.developers ? html`<p class="hint">You have more seats than developers.</p>` : null}
    ${entry.billing === 'annual' && monthly > 0 ? html`<p class="hint">Billed yearly, ${formatMoney(monthly * MONTHS_PER_YEAR)} for 12 months.</p>` : null}
    <p class="hint">${plan.note ?? ''}${credit?.amount > 0 ? ` Includes ${formatMoney(credit.amount)} of pooled ${credit.provider} API credits a month.` : ''} ${sourceLink(plan.sourceUrl, `Checked ${formatDate(plan.verified)}`)}</p>
    ${actionButton({ id: `remove-team-${plan.id}`, action: 'remove-team-plan', target: plan.id, label: 'Remove', accessibleName: `Remove ${plan.name}`, style: 'link' })}</section>`;
}

function describeSeat({ flatPrice, seats }, { name }, price) {
  if (flatPrice !== null) return 'Members';
  const label = seats.length > 1 ? `${name} seats` : 'Seats';
  return price === null ? `${label}, no public price` : `${label}, ${formatMoney(price)}`;
}

function creditPanel(credits) {
  return html`<section class="panel" id="team-credits"><h2>Pooled API credits</h2>
    <ul class="credit-list">${credits.map(({ planId, name, provider, amount, saving, isClaimed }) => html`<li>${switchField({ id: `team-claim-${planId}`, field: 'team-claim', target: planId, label: `${name} credits are claimed`, isOn: isClaimed })}
      <p class="hint">${saving > 0 ? `${isClaimed ? 'They cover' : 'They could cover'} ${formatMoney(saving)} of your ${provider} API spending. The pool holds ${formatMoney(amount)} a month.` : `Up to ${formatMoney(amount)} a month. You entered no ${provider} API spending, so there is no saving yet.`}</p></li>`)}</ul></section>`;
}

function usagePanel(team, apiCost) {
  const { heavyCount, otherCount, perHeavy, perOther } = splitTeamUsage(team, apiCost);
  return html`<section class="panel" id="team-split"><h2>How the API cost splits</h2><table><caption class="visually-hidden">API cost a month for each group</caption><thead><tr><th scope="col">Group</th><th scope="col" class="amount">People</th><th scope="col" class="amount">Each, a month</th></tr></thead><tbody>
      ${heavyCount ? html`<tr><th scope="row">Heavy users</th><td class="amount">${heavyCount}</td><td class="amount">${formatMoney(perHeavy)}</td></tr>` : null}
      ${otherCount ? html`<tr><th scope="row">Everyone else</th><td class="amount">${otherCount}</td><td class="amount">${formatMoney(perOther)}</td></tr>` : null}</tbody></table>
    <p class="hint">Before credits. Based on your assumption that heavy users cause ${otherCount === 0 ? PERCENT : team.heavySharePercent}% of it.</p></section>`;
}
