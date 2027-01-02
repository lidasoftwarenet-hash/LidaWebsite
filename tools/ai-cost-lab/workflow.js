import { calculateStack, estimateAgentRun, findAssignment, findModel } from './cost-engine.js';
import { API_PROVIDERS } from './plans.js';
import { SESSION_PRESETS } from './workloads.js';

const OTHER_PROVIDER = 'Other API';
const API_PREFIX = 'api:';

export const WORKFLOW_STAGES = [
  { id: 'planning', name: 'Planning and architecture', capability: 'chat', iconName: 'chat' },
  { id: 'implementation', name: 'Implementation', capability: 'completion', iconName: 'completion' },
  { id: 'agent', name: 'Agent coding', capability: 'agent', iconName: 'agent' },
  { id: 'debugging', name: 'Debugging', capability: 'agent', iconName: 'search' },
  { id: 'review', name: 'Code review', capability: 'review', iconName: 'review' },
  { id: 'testing', name: 'Testing', capability: 'agent', iconName: 'limit' },
  { id: 'documentation', name: 'Documentation', capability: 'chat', iconName: 'token' },
  { id: 'automation', name: 'Automation', capability: 'automation', iconName: 'automation' },
];

export const WORK_SIZES = {
  light: { label: 'Small', preset: 'fix' },
  medium: { label: 'Medium', preset: 'feature' },
  heavy: { label: 'Large', preset: 'refactor' },
  agentLab: { label: 'As in Agent Lab', preset: null },
};

const DEFAULT_TASKS = 20;
const DEFAULT_MODEL = 'claude-sonnet-5-6';
const isApi = (sourceId) => sourceId.startsWith(API_PREFIX);

export function createWorkflow() {
  return {
    stages: Object.fromEntries(WORKFLOW_STAGES.map(({ id }) => [id, { isActive: null, runsOn: 'board', modelId: DEFAULT_MODEL, size: id === 'agent' ? 'medium' : 'light', tasks: DEFAULT_TASKS }])),
    routeModelId: null, routedStages: [],
  };
}

export function createStageSession({ session }, { modelId, size, tasks }) {
  const preset = WORK_SIZES[size].preset;
  return { ...session, modelId, ...(preset ? SESSION_PRESETS[preset].values : {}), sessionsPerMonth: tasks };
}

export function resolveStageSource(state, stageId) {
  const { capability } = WORKFLOW_STAGES.find(({ id }) => id === stageId);
  const { runsOn } = state.workflow.stages[stageId];
  if (runsOn === 'api') return { sourceId: null, isPaidPerToken: true };
  if (runsOn !== 'board' && state.subscriptions.some(({ productId }) => productId === runsOn)) return { sourceId: runsOn, isPaidPerToken: false };
  const { sourceId } = findAssignment(state, capability);
  return sourceId && !isApi(sourceId) ? { sourceId, isPaidPerToken: false } : { sourceId, isPaidPerToken: true };
}

export function calculateWorkflow(state, date, { routeModelId = null, routedStages = [] } = {}) {
  const rows = WORKFLOW_STAGES.map((stage) => {
    const settings = state.workflow.stages[stage.id];
    const isActive = settings.isActive ?? !state.unneededStages.includes(stage.capability);
    const source = resolveStageSource(state, stage.id);
    const modelId = routeModelId && source.isPaidPerToken && routedStages.includes(stage.id) ? routeModelId : settings.modelId;
    const estimate = estimateAgentRun(createStageSession(state, { ...settings, modelId }), date, state.customPrices);
    const isIncomplete = estimate.run.cost === null || estimate.contextProblem !== null || estimate.subagentProblem !== null;
    const costPerTask = isIncomplete ? null : estimate.run.cost;
    return {
      ...stage, ...source, ...settings, isActive, modelId, costPerTask, isWithoutCache: estimate.cacheProblem !== null,
      monthly: costPerTask === null ? null : costPerTask * settings.tasks, gap: estimate.contextProblem ? 'context' : isIncomplete ? 'price' : null,
    };
  });
  const activeRows = rows.filter((row) => row.isActive);
  const sumMonthly = (items) => items.reduce((sum, { monthly }) => sum + (monthly ?? 0), 0);
  const apiRows = activeRows.filter((row) => row.isPaidPerToken);
  const planRows = activeRows.filter((row) => !row.isPaidPerToken);
  return {
    rows, apiRows, planRows, apiMonthly: sumMonthly(apiRows), isLowerBound: apiRows.some(({ monthly }) => monthly === null),
    planEquivalent: sumMonthly(planRows), isPlanEquivalentPartial: planRows.some(({ monthly }) => monthly === null),
  };
}

export function listWorkflowSpending(workflow) {
  const amounts = new Map();
  for (const { modelId, monthly } of workflow.apiRows) {
    if (monthly === null) continue;
    const model = findModel(modelId);
    const isDirect = !model.host && API_PROVIDERS.some(({ name }) => name === model.provider);
    const provider = isDirect ? model.provider : OTHER_PROVIDER;
    amounts.set(provider, (amounts.get(provider) ?? 0) + monthly);
  }
  return [...amounts].map(([provider, amount]) => ({ provider, amount }));
}

export function applyWorkflowSpending(state, workflow) {
  const spending = listWorkflowSpending(workflow).map(({ provider, amount }) => ({
    provider, amount: Math.round(amount * 100) / 100, channel: state.apiSpending.find((entry) => entry.provider === provider)?.channel ?? 'unsure',
  }));
  return { ...state, apiSpending: spending };
}

export const findKnownApiSpending = (state) => calculateStack({ ...state, subscriptions: [] }).monthly;
