import { actionButton, kpi, numberField, selectField, switchField } from './controls.js';
import { findModel, MONTHS_PER_YEAR } from './cost-engine.js';
import { html } from './dom.js';
import { formatEstimate, formatMoney, formatNumber, formatTotal } from './format.js';
import { icon } from './icons.js';
import { explanation, labHeader, modelButton, optionalModel } from './lab-parts.js';
import { stackedBar } from './charts.js';
import { findSourceName } from './marks.js';
import { calculateWorkflow, findKnownApiSpending, WORK_SIZES, WORKFLOW_STAGES } from './workflow.js';

const TONES = ['first', 'second', 'third', 'none'];
const NAMED_PARTS = 3;
const UNCHANGED_LIMIT = 0.005;
const GAPS = { price: 'No list price', context: 'Too long for this model' };
const sizeOptions = Object.entries(WORK_SIZES).map(([value, { label }]) => ({ value, label }));

export function workflowLab(state, drafts, view, date) {
  const workflow = calculateWorkflow(state, date);
  const activeCount = workflow.apiRows.length + workflow.planRows.length;
  return html`${labHeader('workflow', 'What does each step of your work cost?', 'Give each step a tool, a model and a size. Then see what happens when you move work to another model.')}
    <div class="output" id="workflow-output">
      ${activeCount ? workflowFigures(workflow) : html`<section class="empty-state" id="workflow-empty"><h2>No steps are on</h2><p>Turn on the steps you use AI for.</p></section>`}
      <section class="panel" id="workflow-stages"><h2>Your steps</h2><p class="hint">Plan steps are already paid for. We show what the same work would cost at API rates, outside your bill.</p>
        <ul class="workflow-list">${workflow.rows.map((row) => stageRow(state, row, drafts, date))}</ul></section>
      ${workflow.apiRows.length ? html`${costShares(workflow)}${routing(state, workflow, date)}${billLink(state, workflow)}` : null}
      ${explanation('workflow-explanation', 'Assumes every task of a step is one agent session of the size you chose, at list prices or your own.', [
        { term: 'Sizes', text: 'Small, medium and large are the examples in Agent Lab. Caching, retries and subagents also come from there.' },
        { term: 'Tools', text: 'A step follows your patch bay unless you choose another tool here.' },
        { term: 'Other models', text: 'A cheaper model may need more calls or more fixes. This is a price comparison, not a quality claim.' }])}
    </div>`;
}

function workflowFigures({ apiRows, planRows, apiMonthly, isLowerBound, planEquivalent, isPlanEquivalentPartial }) {
  const toText = (amount, isPartial) => (isPartial ? (amount > 0 ? `${formatEstimate(amount)}+` : 'Unknown') : formatEstimate(amount));
  return html`<dl class="figures" id="workflow-figures">
    ${kpi({ id: 'workflow-month', label: 'API steps, a month', text: toText(apiMonthly, isLowerBound), size: 'large', detail: apiRows.length ? `${apiRows.length} ${apiRows.length === 1 ? 'step' : 'steps'}, estimated` : 'No step is paid per token' })}
    ${kpi({ id: 'workflow-year', label: 'API steps, a year', text: toText(apiMonthly * MONTHS_PER_YEAR, isLowerBound), detail: 'At the same pace' })}
    ${kpi({ id: 'workflow-plans', label: 'Plan steps at API rates', text: planRows.length ? toText(planEquivalent, isPlanEquivalentPartial) : 'None', detail: planRows.length ? 'Not part of your bill' : 'No step uses a plan' })}</dl>`;
}

function stageRow(state, row, drafts, date) {
  const { id, name, iconName, isActive, isPaidPerToken, sourceId, runsOn, modelId, size, tasks, monthly, costPerTask, gap, isWithoutCache } = row;
  const settings = state.workflow.stages[id];
  const boardName = sourceId && settings.runsOn === 'board' ? findSourceName(sourceId) : null;
  const tools = [{ value: 'board', label: boardName ? boardName : 'No tool, so API' }, { value: 'api', label: 'API' },
    ...state.subscriptions.filter(({ productId }) => settings.runsOn === productId || sourceId !== productId).map(({ productId }) => ({ value: productId, label: findSourceName(productId) }))];
  const selectedTool = tools.some(({ value }) => value === runsOn) ? runsOn : 'board';
  return html`<li class="workflow-stage" id="workflow-${id}" data-active="${isActive}">
    <div class="workflow-name">${icon(iconName)}${switchField({ id: `workflow-active-${id}`, field: 'workflow-active', target: id, label: name, isOn: isActive })}</div>
    ${isActive ? html`<div class="workflow-fields">
      ${selectField({ id: `workflow-tool-${id}`, field: 'workflow-tool', target: id, label: 'Runs on', options: tools, selected: selectedTool })}
      ${modelButton(`workflow-${id}`, modelId, state.customPrices, date)}
      ${selectField({ id: `workflow-size-${id}`, field: 'workflow-size', target: id, label: 'Task size', options: sizeOptions, selected: size })}
      ${numberField({ id: `workflow-tasks-${id}`, field: 'workflow-tasks', target: id, label: 'Tasks a month', value: tasks, limit: 'tasks', draft: drafts.get(`workflow-tasks-${id}`) })}</div>
      <p class="workflow-cost"><strong>${monthly === null ? GAPS[gap] : formatEstimate(monthly)}</strong><span>${monthly === null ? 'Choose another model or enter a price' : `${formatEstimate(costPerTask)} a task, ${isPaidPerToken ? 'on your API bill' : 'in your plan'}${isWithoutCache ? ', without caching' : ''}`}</span></p>` : null}</li>`;
}

function costShares({ apiRows, apiMonthly }) {
  const priced = apiRows.filter(({ monthly }) => monthly > 0).sort((first, second) => second.monthly - first.monthly);
  if (priced.length < 2) return null;
  const named = priced.slice(0, NAMED_PARTS).map(({ name, monthly }, index) => ({ name, amount: monthly, tone: TONES[index] }));
  const rest = priced.slice(NAMED_PARTS).reduce((sum, { monthly }) => sum + monthly, 0);
  const parts = rest > 0 ? [...named, { name: 'All other steps', amount: rest, tone: TONES.at(-1) }] : named;
  return html`<section class="panel" id="workflow-shares"><h2>${priced[0].name} is ${Math.round((priced[0].monthly / apiMonthly) * 100)}% of the API cost</h2>${stackedBar(parts)}
    <ul class="part-list">${parts.map(({ name, amount, tone }) => html`<li><span class="swatch" data-tone="${tone}" aria-hidden="true"></span><span>${name}</span><span class="hint"></span><span class="amount">${formatEstimate(amount)}</span></li>`)}</ul></section>`;
}

function routing(state, workflow, date) {
  const { routeModelId, routedStages } = state.workflow;
  const candidates = workflow.apiRows.map(({ id }) => id);
  const moved = candidates.filter((id) => routedStages.includes(id));
  const result = routeModelId && moved.length ? calculateWorkflow(state, date, { routeModelId, routedStages: moved }) : null;
  const isComparable = result && !result.isLowerBound && !workflow.isLowerBound;
  const difference = result ? result.apiMonthly - workflow.apiMonthly : 0;
  return html`<section class="panel" id="workflow-routing"><h2>${describeRouting(result, isComparable, difference, routeModelId)}</h2>
    <p class="hint">Price only. We do not assume that another model gives the same results.</p>
    <div class="routing">${optionalModel({ field: 'route', label: 'Move them to', modelId: routeModelId, emptyLabel: 'Choose a model', customPrices: state.customPrices, date })}
      <fieldset class="option-list" id="routed-stages"><legend>Steps to move</legend>${WORKFLOW_STAGES.filter(({ id }) => candidates.includes(id)).map(({ id, name }) => switchField({ id: `route-${id}`, field: 'route-stage', target: id, label: name, isOn: routedStages.includes(id) }))}</fieldset></div>
    ${result ? html`<table><caption class="visually-hidden">API cost of each step before and after the move</caption><thead><tr><th scope="col">Step</th><th scope="col" class="amount">Now</th><th scope="col" class="amount">After</th></tr></thead>
      <tbody>${result.apiRows.map(({ id, name, monthly }) => html`<tr><th scope="row">${name}</th>${[workflow.apiRows.find((row) => row.id === id).monthly, monthly].map((amount) => html`<td class="amount">${amount === null ? 'Unknown' : formatEstimate(amount)}</td>`)}</tr>`)}</tbody>
      <tfoot><tr><th scope="row">A month</th><td class="amount">${formatEstimate(workflow.apiMonthly)}${workflow.isLowerBound ? '+' : ''}</td><td class="amount">${formatEstimate(result.apiMonthly)}${result.isLowerBound ? '+' : ''}</td></tr></tfoot></table>` : null}</section>`;
}

function describeRouting(result, isComparable, difference, routeModelId) {
  if (!result) return 'Move steps to another model';
  if (!isComparable) return 'A missing price blocks this comparison';
  if (Math.abs(difference) < UNCHANGED_LIMIT) return 'Moving these steps costs about the same';
  return `On ${findModel(routeModelId).name}, these steps cost ${formatEstimate(Math.abs(difference))} ${difference < 0 ? 'less' : 'more'} a month`;
}

function billLink(state, workflow) {
  const entered = state.apiSpending.length > 0;
  return html`<section class="panel bill-link" id="workflow-bill"><div><h2>Use this estimate in your stack</h2>
    <p class="hint">${entered ? `Your stack now has ${formatMoney(findKnownApiSpending(state))} a month of API spending that you entered. The estimate would replace it, so nothing is counted twice.` : 'Your stack has no API spending yet. This adds the estimate to your total.'}${workflow.isLowerBound ? ' Steps without a price are left out.' : ''}</p></div>
    ${workflow.apiMonthly > 0 ? actionButton({ id: 'use-workflow', action: 'use-workflow', label: `Use ${formatTotal(Math.round(workflow.apiMonthly * 100) / 100, workflow.isLowerBound)} a month` }) : null}</section>`;
}
