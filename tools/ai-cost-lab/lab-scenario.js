import { lineChart, stackedBar } from './charts.js';
import { actionButton, kpi, numberField, selectField, textField } from './controls.js';
import { calculateStack, MONTHS_PER_YEAR } from './cost-engine.js';
import { html } from './dom.js';
import { formatEstimate, formatList, formatMoney, formatTotal } from './format.js';
import { emptyStack, explanation, labHeader, optionalModel } from './lab-parts.js';
import { findToolColor, isApiSource, sourceMark } from './marks.js';
import { findPlan, findProduct, isCustomProduct, PRODUCTS, STAGES } from './plans.js';
import { evaluateScenario } from './scenarios.js';
import { MAXIMUM_SCENARIOS, SCENARIO_NAME_LENGTH, SCENARIO_TEMPLATES } from './state.js';
import { createSlider } from './workloads.js';

const UNCHANGED_LIMIT = 0.005;
const isUnchanged = (difference) => Math.abs(difference) < UNCHANGED_LIMIT;
const nameStages = (stageIds) => formatList(stageIds.map((stageId) => STAGES.find(({ id }) => id === stageId).name.toLowerCase()));
export const nameScenario = ({ id, name }) => name.trim() || `Scenario ${id}`;

export function scenarioLab(state, drafts, view, date) {
  const current = calculateStack(state);
  const header = labHeader('scenario', 'What if you changed something?', 'Build alternatives beside today. Your real stack stays as it is.');
  if (current.lines.length === 0) return html`${header}${emptyStack('scenario', 'Nothing to compare yet')}`;
  const results = state.scenarios.map((scenario) => evaluateScenario(state, scenario, date));
  const selected = results.find(({ scenario }) => scenario.id === view.openScenario) ?? results.at(-1);
  const largest = Math.max(1, current.monthly, ...results.map(({ costs }) => costs.monthly));
  return html`${header}<div class="output">
    <section class="panel race" id="scenario-race"><h2>${describeBest(current, results)}</h2>
      ${raceRow('Today', current, largest)}${results.map(({ scenario, costs }) => raceRow(nameScenario(scenario), costs, largest, { id: scenario.id, isSelected: scenario === selected?.scenario }))}</section>
    ${state.scenarios.length < MAXIMUM_SCENARIOS ? html`<div class="templates" id="scenario-templates"><p>${results.length ? 'Add another' : 'Try one'}</p><ul>${Object.entries(SCENARIO_TEMPLATES).map(([id, label]) => html`<li>${actionButton({ id: `template-${id}`, action: 'add-scenario', target: id, label, style: 'chip', iconName: 'add' })}</li>`)}</ul></div>` : html`<p class="hint">You have ${MAXIMUM_SCENARIOS} scenarios. Delete one to add another.</p>`}
    ${results.length > 1 ? comparisonTable(current, results) : null}
    ${selected ? scenarioEditor(state, selected, current, drafts, date) : null}
    ${explanation('scenario-explanation', 'Uses list prices for new plans, and your own assumptions for growth and price changes.', [
      { term: 'Scenario', text: 'Copies your stack and applies the changes you choose.' },
      { term: 'Price change', text: 'Your own assumption. It is not an announced price.' },
      { term: 'Credits', text: 'Credits you claimed are applied again, only to spending they can cover.' },
      { term: 'Estimates', text: 'Agent sessions, workflow steps and team costs are estimates. They are shown beside your bill and never added to it.' }])}</div>`;
}

function describeBest(current, results) {
  const known = results.filter(({ isComparable }) => isComparable);
  if (known.length === 0) return current.isLowerBound && current.monthly === 0 ? 'Add the missing prices to compare' : `Today you pay ${formatTotal(current.monthly, current.isLowerBound)} a month`;
  const best = known.reduce((cheapest, result) => (result.costs.monthly < cheapest.costs.monthly ? result : cheapest));
  return best.difference < -UNCHANGED_LIMIT ? `${nameScenario(best.scenario)} costs ${formatMoney(-best.difference)} less a month` : 'Today costs the least of these';
}

function raceRow(name, costs, largest, choice = null) {
  const segments = costs.lines.filter(({ amount, payer }) => amount > 0 && payer === 'me').map(({ id, amount }) => ({ amount, tool: findToolColor(id), isApi: isApiSource(id) }));
  const gross = segments.reduce((sum, { amount }) => sum + amount, 0);
  const label = choice ? html`<button type="button" class="link" id="open-scenario-${choice.id}" data-action="open-scenario" data-target="${choice.id}" aria-pressed="${choice.isSelected}">${name}</button>` : html`<span>${name}</span>`;
  return html`<div class="race-row">${label}<div class="race-track">${stackedBar(segments, gross > 0 ? Math.min(1, costs.monthly / largest) : 0)}</div><strong class="amount">${formatTotal(costs.monthly, costs.isLowerBound)}</strong></div>`;
}

const formatDifference = (difference) => (isUnchanged(difference) ? 'Same' : `${formatMoney(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'}`);

function comparisonTable(current, results) {
  return html`<section class="panel" id="scenario-comparison"><h2>Side by side</h2><div class="table-scroll" tabindex="0" role="region" aria-label="Scenarios side by side"><table class="wide-table">
    <thead><tr><th scope="col">Scenario</th><th scope="col" class="amount">A month</th><th scope="col" class="amount">A year</th><th scope="col" class="amount">Against today, a year</th><th scope="col">Work you lose</th></tr></thead>
    <tbody><tr><th scope="row">Today</th><td class="amount">${formatTotal(current.monthly, current.isLowerBound)}</td><td class="amount">${formatTotal(current.monthly * MONTHS_PER_YEAR, current.isLowerBound)}</td><td class="amount">Baseline</td><td>None</td></tr>
      ${results.map(({ scenario, costs, isComparable, annualDifference, lostStageIds }) => html`<tr><th scope="row">${nameScenario(scenario)}</th><td class="amount">${formatTotal(costs.monthly, costs.isLowerBound)}</td><td class="amount">${formatTotal(costs.monthly * MONTHS_PER_YEAR, costs.isLowerBound)}</td><td class="amount">${isComparable ? formatDifference(annualDifference) : 'Unknown'}</td><td>${lostStageIds.length ? nameStages(lostStageIds) : 'None'}</td></tr>`)}</tbody></table></div></section>`;
}

function scenarioEditor(state, result, current, drafts, date) {
  const { scenario, costs, difference, annualDifference, isComparable, lostStageIds, gainedStageIds, lostCredits, work } = result;
  const target = String(scenario.id);
  const name = nameScenario(scenario);
  const isSame = isUnchanged(difference);
  const monthText = !isComparable ? 'A missing price blocks the comparison' : isSame ? 'Same as today' : `${formatDifference(difference)} than today`;
  const yearText = !isComparable ? 'Needs every price' : isSame ? 'No change' : formatDifference(annualDifference);
  return html`<section class="panel scenario" id="scenario-${target}"><div class="panel-header"><h2>${name}</h2><div class="button-row">
      ${state.scenarios.length < MAXIMUM_SCENARIOS ? actionButton({ id: `duplicate-scenario-${target}`, action: 'duplicate-scenario', target, label: 'Duplicate', accessibleName: `Duplicate ${name}`, style: 'link' }) : null}
      ${actionButton({ id: `remove-scenario-${target}`, action: 'remove-scenario', target, label: 'Delete', accessibleName: `Delete ${name}`, style: 'link' })}</div></div>
    <dl class="figures">${kpi({ id: `scenario-${target}-month`, label: 'A month', text: formatTotal(costs.monthly, costs.isLowerBound), tone: !isComparable || isSame ? '' : difference > 0 ? 'warning' : 'good', detail: monthText })}
      ${kpi({ id: `scenario-${target}-year`, label: 'A year', text: formatTotal(costs.monthly * MONTHS_PER_YEAR, costs.isLowerBound), detail: yearText })}</dl>
    ${lostStageIds.length ? html`<p class="warning-text">${scenario.unavailableId ? 'This work stops' : 'You lose'}: ${nameStages(lostStageIds)}.</p>` : null}
    ${gainedStageIds.length ? html`<p>You gain ${nameStages(gainedStageIds)}.</p>` : null}
    ${lostCredits.map(({ amount, provider }) => html`<p class="warning-text">You lose $${amount} of included ${provider} API credits a month.</p>`)}
    ${work.length ? workTable(work) : null}
    ${scenarioFields(state, scenario, target, drafts, date)}
    ${isComparable && !isSame ? yearChart(current, costs, name) : null}</section>`;
}

function workTable(work) {
  const describe = (amount) => (amount === null ? 'Unknown' : formatEstimate(amount));
  return html`<table id="scenario-work"><caption>Estimates beside your bill, a month</caption><thead><tr><th scope="col">Estimate</th><th scope="col" class="amount">Today</th><th scope="col" class="amount">Here</th></tr></thead>
    <tbody>${work.map(({ name, today, later }) => html`<tr><th scope="row">${name}</th><td class="amount">${describe(today)}</td><td class="amount">${describe(later)}</td></tr>`)}</tbody></table>`;
}

function yearChart(current, costs, name) {
  const positions = Array.from({ length: MONTHS_PER_YEAR }, (_, index) => index + 1);
  const accumulate = ({ monthly }) => positions.map((month) => monthly * month);
  return html`<div id="scenario-chart-area"><h3>Total paid over 12 months</h3>${lineChart({ id: 'scenario-chart', title: 'Total paid over 12 months', positionName: 'Month', positions, formatValue: formatMoney, hasEndValues: true,
    series: [{ name, tone: 'first', values: accumulate(costs) }, { name: 'Today', tone: 'second', values: accumulate(current) }] })}</div>`;
}

function scenarioFields(state, scenario, target, drafts, date) {
  const { session } = scenario;
  const addable = PRODUCTS.filter(({ id }) => !state.subscriptions.some(({ productId }) => productId === id) && !scenario.addedPlans[id]);
  const optionalNumber = (name, label, value, limit, today) => numberField({ id: `scenario-${name}-${target}`, field: 'scenario-number', target: `${target}:${name}`, label, value, limit, draft: drafts.get(`scenario-${name}-${target}`), placeholder: today, isRow: true });
  return html`<div class="scenario-fields" id="scenario-fields-${target}">
    ${textField({ id: `scenario-name-${target}`, field: 'scenario-name', target, label: 'Name', value: scenario.name, maximumLength: SCENARIO_NAME_LENGTH })}
    <div class="scenario-columns"><div class="scenario-group"><h3>Plans</h3>
      ${state.subscriptions.map(({ productId, planId }) => planRow(productId, selectField({ id: `scenario-${target}-${productId}`, field: 'scenario-plan', target: `${target}:${productId}`, label: findProduct(productId).name, selected: scenario.planChanges[productId] ?? 'same',
        options: [{ value: 'same', label: isCustomProduct(productId) ? 'Keep it' : `Keep ${findPlan(planId).name}` }, ...listPlanOptions(productId, planId), { value: 'removed', label: 'Remove it' }] })))}
      ${Object.entries(scenario.addedPlans).map(([productId, planId]) => planRow(productId, selectField({ id: `scenario-${target}-${productId}`, field: 'scenario-added', target: `${target}:${productId}`, label: findProduct(productId).name, selected: planId,
        options: [...listPlanOptions(productId, null), { value: 'removed', label: 'Do not add it' }] })))}
      ${addable.length ? selectField({ id: `scenario-add-${target}`, field: 'scenario-add', target, label: 'Add a subscription', selected: 'none', options: [{ value: 'none', label: 'Choose a tool' }, ...addable.map(({ id, name }) => ({ value: id, label: name }))] }) : null}
      ${state.subscriptions.length ? selectField({ id: `scenario-unavailable-${target}`, field: 'scenario-unavailable', target, label: 'Tool that is unavailable', selected: scenario.unavailableId ?? 'none', options: [{ value: 'none', label: 'None' }, ...state.subscriptions.map(({ productId }) => ({ value: productId, label: findProduct(productId).name }))] }) : null}</div>
    <div class="scenario-group"><h3>Prices and usage</h3>
      ${state.apiSpending.length ? scenarioSlider(drafts, 'scenario-api', target, 'apiMultiplier', 'API spending compared to today', scenario.apiMultiplier, 'multiplier', 'times') : null}
      ${scenarioSlider(drafts, 'scenario-price', target, 'priceChangePercent', 'Change in plan prices', scenario.priceChangePercent, 'priceChange', '%')}</div></div>
    <details id="scenario-work-${target}"><summary>Change models, sessions or team size</summary><div class="details-body">
      <p class="hint">These change estimates from the other labs. Your bill above stays the same.</p>
      ${optionalModel({ field: `scenario-session-${target}`, label: 'Model in Agent Lab', modelId: session.modelId, emptyLabel: 'Same as today', customPrices: state.customPrices, date })}
      ${optionalNumber('calls', 'Calls in a session', session.calls, 'optionalCalls', String(state.session.calls))}
      ${optionalNumber('sessionsPerMonth', 'Sessions a month', session.sessionsPerMonth, 'optionalSessions', String(state.session.sessionsPerMonth))}
      ${selectField({ id: `scenario-cache-${target}`, field: 'scenario-cache', target, label: 'Prompt caching', selected: session.isCached === null ? 'same' : String(session.isCached), options: [{ value: 'same', label: 'Same as today' }, { value: 'true', label: 'On' }, { value: 'false', label: 'Off' }] })}
      ${optionalModel({ field: `scenario-workflow-${target}`, label: 'Model for all API steps in Workflow Lab', modelId: scenario.workflowModelId, emptyLabel: 'Same as today', customPrices: state.customPrices, date })}
      ${state.team.plans.length ? optionalNumber('developers', 'Developers in the team', scenario.developers, 'optionalDevelopers', String(state.team.developers)) : html`<p class="hint">Add a plan in Team Lab to change the team size here.</p>`}
    </div></details></div>`;
}

const planRow = (productId, field) => html`<div class="scenario-tool">${sourceMark(productId)}${field}</div>`;

function listPlanOptions(productId, currentPlanId) {
  return findProduct(productId).plans.filter(({ id, monthlyPrice }) => id !== currentPlanId && monthlyPrice !== null).map(({ id, name, monthlyPrice }) => ({ value: id, label: `${name}, ${formatMoney(monthlyPrice)}` }));
}

function scenarioSlider(drafts, field, target, sliderName, label, value, limit, suffix) {
  const id = `${field}-${target}`;
  return numberField({ id, field, target, label, value, limit, suffix, draft: drafts.get(id), slider: createSlider(sliderName, value, `${value} ${suffix}`) });
}
