import { actionButton, kpi, numberField, switchField } from './controls.js';
import { MONTHS_PER_YEAR } from './cost-engine.js';
import { html } from './dom.js';
import { formatDate, formatList, formatMoney, formatPrice, formatTotal } from './format.js';
import { emptyStack, explanation, labHeader } from './lab-parts.js';
import { sourceMark } from './marks.js';
import { findFixedReason, optimizeStack, STRATEGIES } from './optimizer.js';
import { CATALOG_VERIFIED, findPlan, findProduct, nameSubscription, STAGES } from './plans.js';
import { MAXIMUM_SCENARIOS } from './state.js';

const UNCHANGED_LIMIT = 0.005;
const RULES = {
  allowsNewTools: 'Suggest tools I do not have',
  allowsFreePlans: 'Consider free plans',
  keepsDailyPlans: 'Never downgrade tools I use daily',
  needsBackup: 'Essential work must have a backup',
};
const BLOCKERS = {
  work: { title: 'Choose the work you need first', text: 'Every kind of work is marked as not needed, so there is nothing to cover.' },
  coverage: { title: 'No combination covers all the work you need', text: 'Official pages do not document a tool for every kind of work under these rules. Allow new tools, or mark work as not needed.' },
  backup: { title: 'No combination gives your essential work a backup', text: 'Turn off the backup rule, allow new tools, or unlock a tool.' },
};
const FIXED_REASONS = { employer: 'Paid by your employer, so it stays', price: 'Its price is missing, so it stays' };

const nameStages = (stageIds) => formatList(stageIds.map((stageId) => STAGES.find(({ id }) => id === stageId).name.toLowerCase()));

export function optimizerLab(state, drafts, view, date) {
  const header = labHeader('optimizer', 'Could a different stack cost less?', 'We compare combinations of plans that cover the work you need. You choose the rules.');
  if (state.subscriptions.length + state.apiSpending.length === 0) return html`${header}${emptyStack('optimizer', 'Add your tools first')}`;
  const result = optimizeStack(state, date);
  return html`${header}<div class="lab-layout">
    ${optimizerInputs(state, drafts)}
    <div class="output" id="optimizer-output">${result.blockers.length ? blockerNotice(state, result) : html`
      ${currentSummary(state, result)}
      ${result.alternatives.map((alternative) => alternativePanel(state, alternative))}`}
      ${explanation('optimizer-explanation', 'The cheapest option is not always the best one. Quality, limits and the time to switch are not in these numbers.', [
        { term: 'Work covered', text: 'Only what official pages document, plus the tools you connected yourself.' },
        { term: 'Backup', text: 'Two tools from different companies cover the same work. Two tools from one company do not count as a backup.' },
        { term: 'New tools', text: 'Up to two new tools at list price, billed monthly.' },
        { term: 'API spending', text: 'Stays as you entered it. A plan is never assumed to replace it.' },
        { term: 'Capacity', text: 'Most plan limits are not published, so a cheaper plan may run out sooner.' },
        { term: 'Prices', text: `Plan prices were checked ${formatDate(CATALOG_VERIFIED)}. Plans with outdated prices are not suggested.` }])}</div>
  </div>`;
}

function optimizerInputs(state, drafts) {
  return html`<form class="inputs" id="optimizer-inputs">
    ${numberField({ id: 'optimizer-budget', field: 'budget', label: 'Monthly budget', value: state.budget, limit: 'price', draft: drafts.get('optimizer-budget'), prefix: '$', placeholder: 'Optional', isRow: true })}
    <fieldset class="option-list" id="optimizer-rules"><legend>Rules</legend>${Object.entries(RULES).map(([id, label]) => switchField({ id: `rule-${id}`, field: 'optimizer-rule', target: id, label, isOn: state.optimizer[id] }))}</fieldset>
    ${state.subscriptions.length ? html`<fieldset class="option-list" id="optimizer-locks"><legend>Keep these tools as they are</legend>${state.subscriptions.map((subscription) => lockSwitch(state, subscription))}</fieldset>` : null}
    <p class="linked-session"><span>Needed and essential work come from your patch bay.</span><button type="button" class="link" id="optimizer-open-board" data-action="go-simple">Change them there</button></p>
  </form>`;
}

function lockSwitch(state, subscription) {
  const reason = FIXED_REASONS[findFixedReason(state, subscription)];
  return html`${switchField({ id: `lock-${subscription.productId}`, field: 'lock', target: subscription.productId, label: nameSubscription(subscription), isOn: reason !== undefined || state.lockedTools.includes(subscription.productId), isDisabled: reason !== undefined, describedBy: reason ? `lock-${subscription.productId}-reason` : null })}
    ${reason ? html`<p class="hint" id="lock-${subscription.productId}-reason">${reason}.</p>` : null}`;
}

function blockerNotice(state, { blockers: [blocker], cheapest, apiCost, current }) {
  const notice = BLOCKERS[blocker] ?? {
    title: `Nothing that fits costs ${formatMoney(state.budget)} or less`,
    text: `The cheapest combination that follows your rules costs ${current.isLowerBound ? 'at least ' : ''}${formatMoney(cheapest?.cost + apiCost)} a month${apiCost > 0 ? `, and ${formatMoney(apiCost)} of that is your API spending` : ''}.`,
  };
  return html`<section class="empty-state" id="optimizer-blocker"><h2>${notice.title}</h2><p>${notice.text}</p></section>`;
}

function currentSummary(state, { current, hasBalanced, needsEssential }) {
  const overBudget = state.budget !== null && current.monthly > state.budget;
  return html`<dl class="figures" id="optimizer-today">
      ${kpi({ id: 'optimizer-month', label: 'Today, a month', text: formatTotal(current.monthly, current.isLowerBound), size: 'large', tone: overBudget ? 'warning' : '', detail: overBudget ? `${formatMoney(current.monthly - state.budget)} over your budget` : current.isLowerBound ? 'A price is missing' : 'Your current stack' })}
      ${kpi({ id: 'optimizer-year', label: 'Today, a year', text: formatTotal(current.monthly * MONTHS_PER_YEAR, current.isLowerBound), detail: 'At the same pace' })}</dl>
    ${state.budget !== null && current.isLowerBound ? html`<p class="hint" id="optimizer-unchecked">A price is missing, so we cannot confirm that these options fit your budget.</p>` : null}
    ${hasBalanced ? null : html`<p class="hint" id="optimizer-balanced">${needsEssential ? 'Star your essential work in the patch bay to also see a balanced option.' : 'No option within your rules gives all essential work a backup, so there is no balanced option.'}</p>`}`;
}

function alternativePanel(state, alternative) {
  const { strategyIds, changes, costs, saving } = alternative;
  const [firstId] = strategyIds;
  const name = formatList(strategyIds.map((id) => STRATEGIES[id].name));
  const isSame = Math.abs(saving) < UNCHANGED_LIMIT;
  const differenceText = isSame ? 'Same as today' : `${formatMoney(Math.abs(saving))} ${saving > 0 ? 'less' : 'more'}`;
  const yearText = isSame ? 'No change' : `${formatMoney(Math.abs(saving) * MONTHS_PER_YEAR)} ${saving > 0 ? 'less' : 'more'}`;
  const canSave = state.scenarios.length < MAXIMUM_SCENARIOS;
  return html`<section class="panel alternative" id="alternative-${firstId}"><div class="panel-header"><div><h2>${name}</h2><p class="hint">${strategyIds.map((id) => STRATEGIES[id].purpose).join('. ')}.</p></div>
      ${changes.length && canSave ? actionButton({ id: `apply-${firstId}`, action: 'apply-alternative', target: firstId, label: 'Save as a scenario', accessibleName: `Save as a scenario: ${name}` }) : null}</div>
    <dl class="figures">${kpi({ id: `${firstId}-month`, label: 'A month', text: formatTotal(costs.monthly, costs.isLowerBound), tone: isSame ? '' : saving > 0 ? 'good' : 'warning', detail: differenceText })}
      ${kpi({ id: `${firstId}-year`, label: 'A year', text: formatTotal(costs.monthly * MONTHS_PER_YEAR, costs.isLowerBound), detail: yearText })}</dl>
    ${changes.length ? html`<ul class="change-list">${changes.map(changeRow)}</ul>` : html`<p>Your current stack already fits. Nothing to change.</p>`}
    <dl class="facts">${consequences(alternative).map(({ term, text }) => html`<div><dt>${term}</dt><dd>${text}</dd></div>`)}</dl>
    ${changes.length && !canSave ? html`<p class="hint">You have ${MAXIMUM_SCENARIOS} scenarios. Delete one to save this.</p>` : null}</section>`;
}

function changeRow({ kind, productId, planId, previous }) {
  const describe = {
    removed: () => `Cancel ${nameSubscription(previous)}`,
    added: () => `Add ${nameSubscription({ productId, planId })}, ${formatPrice(findPlan(planId).monthlyPrice)} a month`,
    changed: () => `Move ${findProduct(productId).name} from ${findPlan(previous.planId).name} to ${findPlan(planId).name}, ${formatPrice(findPlan(planId).monthlyPrice)} a month`,
  };
  return html`<li>${sourceMark(productId)}<span>${describe[kind]()}</span></li>`;
}

function consequences({ changes, lostStageIds, gainedStageIds, backedUpIds, singleStageIds }) {
  const lostCredits = changes.filter(({ kind, planId, previous }) => kind !== 'added' && findPlan(previous.planId).includedApiCredit && !(planId && findPlan(planId).includedApiCredit));
  return [
    { term: 'You lose', text: [lostStageIds.length ? nameStages(lostStageIds) : null, ...lostCredits.map(({ previous }) => `$${findPlan(previous.planId).includedApiCredit.amount} of API credits a month`)].filter(Boolean).join(', ') || 'No documented work' },
    { term: 'You gain', text: gainedStageIds.length ? nameStages(gainedStageIds) : null },
    { term: 'Backup', text: backedUpIds.length ? `${nameStages(backedUpIds)}` : 'None of your work has a second provider' },
    { term: 'No backup', text: singleStageIds.length && backedUpIds.length ? nameStages(singleStageIds) : null },
    { term: 'Not known', text: changes.some(({ kind }) => kind !== 'removed') ? 'Whether the new plan has enough capacity, and how its results compare' : 'Whether the remaining tools have enough capacity for the extra work' },
  ].filter(({ text }) => text).filter(({ term }) => changes.length || term !== 'Not known');
}
