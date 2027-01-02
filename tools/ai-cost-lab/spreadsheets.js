import { MONTHS_PER_YEAR } from './cost-engine.js';
import { STRATEGIES } from './optimizer.js';
import { nameSubscription } from './plans.js';
import { findStageName } from './report-data.js';
import { describeScenario, nameScenario } from './scenarios.js';
import { createScenario, FREQUENCIES } from './state.js';

const BYTE_ORDER_MARK = '\uFEFF';
const LINE_END = '\r\n';
const DECIMALS = 6;
const CURRENCY = 'USD';
const FORMULA_START = /^[\s\u0000-\u001f]*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]|^[\t\r\n]/;
const NEEDS_QUOTES = /[",;\r\n\t]|^\s|\s$/;
const BASIS = { documented: 'List price', entered: 'Entered by you', unknown: 'Price missing', claimed: 'Credit you claimed' };
const TYPES = { subscription: 'Subscription', api: 'API spending', credit: 'Claimed credit' };
const BILLING = { monthly: 'Monthly', annual: 'Yearly', usage: 'By usage' };

const toYear = (monthly) => (monthly === null ? null : monthly * MONTHS_PER_YEAR);
const nameStages = (stageIds) => stageIds.map(findStageName).join('; ');
const formatFlag = (isSet) => (isSet ? 'Yes' : 'No');

function formatCell(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(Number(value.toFixed(DECIMALS))) : '';
  const text = FORMULA_START.test(value) ? `'${value}` : value;
  return NEEDS_QUOTES.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function createCsv({ columns, rows }) {
  return BYTE_ORDER_MARK + [columns, ...rows].map((cells) => `${cells.map(formatCell).join(',')}${LINE_END}`).join('');
}

const createCosts = ({ costs }) => ({
  columns: ['Type', 'Provider', 'Tool', 'Subscription plan', 'Billing period', 'Monthly cost before credits', 'Applied credits a month', 'Net monthly cost to you', 'Net yearly cost to you', 'Price status', 'Paid by', 'Self-reported usage', 'Workflow assignment', 'API use', 'Official source'],
  rows: costs.map((cost) => [TYPES[cost.type], cost.provider, cost.tool, cost.plan, BILLING[cost.billing], cost.gross, cost.credit, cost.net, toYear(cost.net), BASIS[cost.kind], cost.payer === 'employer' ? 'Employer' : 'Me',
    cost.frequency ? FREQUENCIES[cost.frequency] : null, nameStages(cost.stageIds), cost.channel, cost.sourceUrl]),
});

const createScenarios = ({ state, stack, scenarios, optimizer }) => {
  const describe = (kind, name, costs, difference, lostStageIds, changes) => [kind, name, costs.monthly, toYear(costs.monthly), difference === null ? null : -difference, difference === null ? null : toYear(-difference), costs.isLowerBound ? 'Minimum, a price is missing' : 'Complete', nameStages(lostStageIds), changes];
  return {
    columns: ['Kind', 'Scenario', 'Net monthly cost', 'Net yearly cost', 'Estimated monthly savings', 'Estimated yearly savings', 'Total status', 'Work you lose', 'Assumptions'],
    rows: [
      describe('Current', 'Today', stack, 0, [], ''),
      ...scenarios.map(({ scenario, costs, difference, isComparable, lostStageIds }) => describe('Hypothetical', nameScenario(scenario), costs, isComparable ? difference : null, lostStageIds, describeScenario(state, scenario).join(' '))),
      ...(optimizer?.alternatives ?? []).map(({ strategyIds, costs, saving, lostStageIds, planChanges, addedPlans }) => describe('Budget Optimizer', strategyIds.map((id) => STRATEGIES[id].name).join(' and '), costs, -saving, lostStageIds,
        describeScenario(state, createScenario(0, { planChanges, addedPlans })).join(' '))),
    ],
  };
};

const createWorkflowRows = ({ coverage }) => ({
  columns: ['Work', 'Essential', 'Tool', 'Support', 'Chosen backup', 'Other tools that document it'],
  rows: coverage.map(({ name, isEssential, sourceName, status, backupName, alternativeNames }) => [name, formatFlag(isEssential), sourceName ?? 'No tool', { idle: 'Not covered', active: 'Documented', uncertain: 'Not confirmed' }[status], backupName, alternativeNames.join('; ')]),
});

const createSimulations = ({ losses }) => ({
  columns: ['Tool', 'Work that stops at its limit', 'Net monthly cost at its limit', 'Work without a tool if cancelled', 'Net monthly cost if cancelled', 'Cost change if cancelled'],
  rows: losses.map(({ name, limit, cancelled }) => [name, nameStages(limit.stoppedIds), limit.after.monthly, nameStages(cancelled.stoppedIds), cancelled.after.monthly, cancelled.isDifferenceKnown ? cancelled.difference : null]),
});

const createSteps = ({ workflow }) => ({
  columns: ['Step', 'Runs on', 'Model', 'Tasks a month', 'Estimated cost a task', 'Estimated monthly cost at API rates', 'Part of an API bill'],
  rows: workflow.rows.filter(({ isActive }) => isActive).map(({ name, sourceId, modelId, tasks, costPerTask, monthly, isPaidPerToken }) => [name, sourceId ?? 'API', modelId, tasks, costPerTask, monthly, formatFlag(isPaidPerToken)]),
});

const createCalls = ({ session }) => ({
  columns: ['Model', 'Call', 'Context tokens', 'Estimated cost', 'Estimated running total'],
  rows: session.estimate.run.main.callCosts.map(({ call, context, cost, cumulativeCost }) => [session.model.name, call, context, cost, cumulativeCost]),
});

const createTeamRows = ({ team }) => ({
  columns: ['Type', 'Item', 'Billing period', 'Seats used', 'Seats billed', 'Monthly cost', 'Applied credits a month', 'Net monthly cost'],
  rows: [
    ...team.plans.map(({ plan, entry, usedSeats, billedSeats, monthly }) => ['Team plan', plan.name, BILLING[entry.billing], usedSeats, billedSeats, monthly, 0, monthly]),
    ['API spending', 'All providers', BILLING.usage, null, null, team.apiCost, 0, team.apiCost],
    ...team.credits.filter(({ isClaimed }) => isClaimed).map(({ name, saving }) => ['Claimed credit', name, null, null, null, 0, saving, -saving]),
  ],
});

const createHistory = ({ snapshots }) => ({
  columns: ['Month', 'Saved on', 'Net monthly cost', 'API spending after credits', 'Budget', 'Total status', 'Tools', 'Plan prices verified on', 'Model prices verified on'],
  rows: snapshots.map(({ month, takenOn, monthly, apiMonthly, budget, isLowerBound, tools, planPricesVerified, modelPricesVerified }) => [month, takenOn, monthly, apiMonthly, budget, isLowerBound ? 'Minimum, a price was missing' : 'Complete', tools.map(nameSubscription).join('; '), planPricesVerified, modelPricesVerified]),
});

const SPREADSHEETS = [
  { id: 'costs', name: 'Costs', fileName: 'LiDa-AI-Costs', basis: 'Current expenses', create: createCosts, isAvailable: ({ hasStack }) => hasStack },
  { id: 'scenarios', name: 'Scenarios and savings', fileName: 'LiDa-AI-Scenarios', basis: 'Hypothetical', create: createScenarios, isAvailable: ({ hasStack, scenarios, optimizer }) => hasStack && scenarios.length + optimizer.alternatives.length > 0 },
  { id: 'workflow', name: 'Workflow coverage', fileName: 'LiDa-AI-Workflow', basis: 'Current setup', create: createWorkflowRows, isAvailable: ({ hasStack, coverage }) => hasStack && coverage.length > 0 },
  { id: 'simulations', name: 'Pull the Plug', fileName: 'LiDa-AI-Simulations', basis: 'Hypothetical', create: createSimulations, isAvailable: ({ losses }) => losses.length > 0 },
  { id: 'team', name: 'Team', fileName: 'LiDa-AI-Team-Costs', basis: 'Estimated', create: createTeamRows, isAvailable: ({ team }) => team !== null },
  { id: 'history', name: 'Monthly history', fileName: 'LiDa-AI-Cost-History', basis: 'Saved checkups', create: createHistory, isAvailable: ({ snapshots }) => snapshots.length > 0 },
  { id: 'steps', name: 'Workflow Lab steps', fileName: 'LiDa-AI-Workflow-Steps', basis: 'Estimated', create: createSteps, isAvailable: ({ hasOwnLabValues, workflow }) => hasOwnLabValues && workflow.rows.some(({ isActive }) => isActive) },
  { id: 'calls', name: 'Agent Lab calls', fileName: 'LiDa-AI-Agent-Calls', basis: 'Estimated', create: createCalls, isAvailable: ({ hasOwnLabValues, session }) => hasOwnLabValues && session.estimate.run.main.callCosts.length > 0 },
];

export function listSpreadsheets(data) {
  return SPREADSHEETS.filter(({ isAvailable }) => isAvailable(data)).map(({ create, isAvailable, ...details }) => {
    const { columns, rows } = create(data);
    const origin = data.isSample ? 'Demonstration data' : 'Your data';
    return { ...details, columns: [...columns, 'Currency', 'Basis', 'Plan prices verified on', 'Data'], rows: rows.map((cells) => [...cells, CURRENCY, details.basis, data.versions.plans, origin]) };
  });
}
