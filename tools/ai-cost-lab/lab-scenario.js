import { stackedBar } from './charts.js';
import { actionButton, kpi, numberField, selectField } from './controls.js';
import { applyScenario, calculateStack, MONTHS_PER_YEAR } from './cost-engine.js';
import { html } from './dom.js';
import { formatList, formatMoney } from './format.js';
import { explanation, labHeader } from './lab-parts.js';
import { findToolColor, sourceMark } from './marks.js';
import { findPlan, findProduct, STAGES } from './plans.js';
import { describeStages } from './plug-simulator.js';
import { MAXIMUM_SCENARIOS, SCENARIO_TEMPLATES } from './state.js';
import { createSlider } from './workloads.js';

const UNCHANGED_LIMIT = 0.005;

export function scenarioLab(state, drafts) {
  const current = calculateStack(state);
  const header = labHeader('scenario', 'What if you changed your stack?', 'Build up to two alternatives beside today. Your real stack stays as it is.');
  if (current.lines.length === 0) {
    return html`${header}<div class="unavailable"><h2>Nothing to compare yet</h2><p>Add your tools, or load the sample stack, then come back.</p><div class="button-row">${actionButton({ id: 'scenario-sample', action: 'sample', label: 'Load the sample', style: 'primary' })}${actionButton({ id: 'go-simple', action: 'go-simple', label: 'Add my tools' })}</div></div>`;
  }
  const results = state.scenarios.map((scenario) => {
    const stack = applyScenario(state, scenario);
    return { scenario, stack, costs: calculateStack(stack) };
  });
  const largest = Math.max(1, ...[current, ...results.map(({ costs }) => costs)].map(({ monthly }) => monthly));
  return html`${header}
    <section class="panel race" id="scenario-race"><h2>${describeBest(current, results)}</h2>
      ${raceRow('Today', current, largest)}${results.map(({ scenario, costs }) => raceRow(scenario.name, costs, largest))}</section>
    ${state.scenarios.length < MAXIMUM_SCENARIOS ? html`<div class="templates" id="scenario-templates"><p>${state.scenarios.length ? 'Add another' : 'Try one'}</p><ul>${Object.entries(SCENARIO_TEMPLATES).map(([id, label]) => html`<li>${actionButton({ id: `template-${id}`, action: 'add-scenario', target: id, label, style: 'chip', iconName: 'add' })}</li>`)}</ul></div>` : null}
    <div class="scenario-grid" id="scenario-grid">${results.map((result) => scenarioColumn(state, result, current, drafts))}</div>
    ${explanation('scenario-explanation', ['Each scenario copies your stack and applies the changes you choose. List prices are used for new plans.', 'A price change is your own assumption. It is not an announced price.', 'Credits you claimed are applied again, only to spending they can cover.'])}`;
}

function describeBest(current, results) {
  const known = results.filter(({ costs }) => !costs.isLowerBound);
  if (current.isLowerBound || known.length === 0) return `Today you pay ${formatMoney(current.monthly)} a month`;
  const best = known.reduce((cheapest, result) => (result.costs.monthly < cheapest.costs.monthly ? result : cheapest));
  const saving = current.monthly - best.costs.monthly;
  return saving > UNCHANGED_LIMIT ? `${best.scenario.name} costs ${formatMoney(saving)} less a month` : 'Today costs the least of these';
}

function raceRow(name, costs, largest) {
  const segments = costs.lines.filter(({ amount, payer }) => amount > 0 && payer === 'me').map(({ id, amount }) => ({ amount, tool: findToolColor(id), isApi: id.startsWith('api:') }));
  const gross = segments.reduce((sum, { amount }) => sum + amount, 0);
  return html`<div class="race-row"><span>${name}</span><div class="race-track">${stackedBar(segments, gross > 0 ? Math.min(1, costs.monthly / largest) : 0)}</div><strong class="amount">${costs.isLowerBound ? 'at least ' : ''}${formatMoney(costs.monthly)}</strong></div>`;
}

function scenarioColumn(state, { scenario, stack, costs }, current, drafts) {
  const difference = costs.monthly - current.monthly;
  const isSame = Math.abs(difference) < UNCHANGED_LIMIT;
  const coveredToday = new Set(describeStages(state).filter(({ sourceId }) => sourceId).map(({ stageId }) => stageId));
  const lostStages = describeStages(stack).filter(({ stageId, sourceId }) => !sourceId && coveredToday.has(stageId)).map(({ stageId }) => STAGES.find(({ id }) => id === stageId).name.toLowerCase());
  const lostCredits = state.subscriptions.filter(({ productId, planId }) => findPlan(planId).includedApiCredit && losesCredit(scenario.planChanges[productId])).map(({ planId }) => findPlan(planId).includedApiCredit);
  const target = String(scenario.id);
  const figureText = isSame ? 'Same as today' : `${formatMoney(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'} than today`;
  return html`<section class="panel scenario" id="scenario-${target}"><div class="panel-header"><h2>${scenario.name}</h2>${actionButton({ id: `remove-scenario-${target}`, action: 'remove-scenario', target, label: 'Delete', accessibleName: `Delete ${scenario.name}`, style: 'link' })}</div>
    <dl class="figures">${kpi({ id: `scenario-${target}-month`, label: costs.isLowerBound ? 'A month, at least' : 'A month', amount: costs.monthly, text: formatMoney(costs.monthly), tone: isSame ? '' : difference > 0 ? 'warning' : 'good', detail: figureText })}
      ${kpi({ id: `scenario-${target}-year`, label: 'A year', amount: costs.monthly * MONTHS_PER_YEAR, text: formatMoney(costs.monthly * MONTHS_PER_YEAR), detail: isSame ? 'No change' : `${formatMoney(Math.abs(difference) * MONTHS_PER_YEAR)} ${difference > 0 ? 'more' : 'less'}` })}</dl>
    ${lostStages.length ? html`<p class="warning-text">You lose ${formatList(lostStages)}.</p>` : null}
    ${lostCredits.map(({ amount, provider }) => html`<p class="warning-text">You lose $${amount} of included ${provider} API credits a month.</p>`)}
    <div class="scenario-fields">${state.subscriptions.map(({ productId, planId }) => html`<div class="scenario-tool">${sourceMark(productId)}${selectField({ id: `scenario-${target}-${productId}`, field: 'scenario-plan', target: `${target}:${productId}`, label: findProduct(productId).name, selected: scenario.planChanges[productId] ?? 'same',
      options: [{ value: 'same', label: `Keep ${findPlan(planId).name}` }, ...findProduct(productId).plans.filter(({ id, monthlyPrice }) => id !== planId && monthlyPrice !== null).map(({ id, name, monthlyPrice }) => ({ value: id, label: `${name}, ${formatMoney(monthlyPrice)}` })), { value: 'removed', label: 'Remove it' }] })}</div>`)}
      ${state.apiSpending.length ? scenarioNumber(drafts, 'scenario-api', target, 'apiMultiplier', 'API usage compared to today', scenario.apiMultiplier, 'multiplier', 'times') : null}
      ${scenarioNumber(drafts, 'scenario-price', target, 'priceChangePercent', 'Change in plan prices', scenario.priceChangePercent, 'priceChange', '%')}</div></section>`;
}

function scenarioNumber(drafts, field, target, sliderName, label, value, limit, suffix) {
  const id = `${field}-${target}`;
  return numberField({ id, field, target, label, value, limit, suffix, draft: drafts.get(id), slider: createSlider(sliderName, value, `${value} ${suffix}`) });
}

function losesCredit(planId) {
  return planId === 'removed' || (planId !== undefined && findPlan(planId).includedApiCredit === null);
}
