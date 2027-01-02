import { verified as MODEL_PRICES_VERIFIED } from '../ai-selector/data.js';
import { CACHE_RULES_VERIFIED, findCachePolicy } from './cache-rules.js';
import { calculateStack, createApiSourceId, estimateAgentRun, estimateTokenCost, findAssignment, findModel, findSourceCoverage, MONTHS_PER_YEAR } from './cost-engine.js';
import { findBenefits, reviewSubscriptions } from './findings.js';
import { findSourceName } from './marks.js';
import { optimizeStack } from './optimizer.js';
import { API_CHANNELS, CATALOG_VERIFIED, findPlan, findProduct, isCustomProduct, STAGES } from './plans.js';
import { describeStages, simulatePull } from './plug-simulator.js';
import { calculateRoi, findRoiExpenses, ROI_FIELDS } from './roi.js';
import { describeScenario, evaluateScenario, nameScenario } from './scenarios.js';
import { createState } from './state.js';
import { calculateTeam } from './team.js';
import { calculateWorkflow } from './workflow.js';

const PROVIDER_NAMES = { claude: 'Anthropic', chatgpt: 'OpenAI', copilot: 'GitHub', grok: 'xAI', google: 'Google', devin: 'Cognition', kiro: 'Amazon Web Services', zed: 'Zed Industries', replit: 'Replit' };
const OTHER_API = 'Other API';
const WAITING = { response: 'wait', fallbackProductId: null, limitFrequency: 'unsure', extraCost: null, usesLabEstimate: false };
const STOPPED_STATUSES = ['paused', 'uncovered'];
const UNCHANGED_LIMIT = 0.005;

export const findStageName = (stageId) => STAGES.find(({ id }) => id === stageId).name;

function describeCostLine(state, line) {
  const base = { ...line, gross: line.amount, credit: 0, net: line.payer === 'me' ? line.amount : 0, plan: '', billing: '', frequency: null, channel: null,
    stageIds: STAGES.map(({ id }) => id).filter((stageId) => !state.unneededStages.includes(stageId) && findAssignment(state, stageId).sourceId === line.id) };
  if (line.amount === null && line.payer === 'me') base.net = null;
  const api = state.apiSpending.find(({ provider }) => createApiSourceId(provider) === line.id);
  if (api) return { ...base, type: 'api', provider: api.provider === OTHER_API ? '' : api.provider, tool: line.label, billing: 'usage', channel: API_CHANNELS[api.channel].label };
  const productId = line.id.replace('credit:', '');
  const { planId, billing, frequency } = state.subscriptions.find((subscription) => subscription.productId === productId);
  const tool = { provider: PROVIDER_NAMES[productId] ?? '', tool: findProduct(productId).name, plan: isCustomProduct(productId) ? '' : findPlan(planId).name };
  if (line.kind === 'claimed') return { ...base, ...tool, type: 'credit', provider: findPlan(planId).includedApiCredit.provider, gross: 0, credit: -line.amount };
  return { ...base, ...tool, type: 'subscription', billing, frequency };
}

function describeCoverage(state) {
  const sourceIds = [...state.subscriptions.map(({ productId }) => productId), ...state.apiSpending.map(({ provider }) => createApiSourceId(provider))];
  return describeStages(state).map((stage) => ({
    ...stage, name: findStageName(stage.stageId), sourceName: stage.sourceId ? findSourceName(stage.sourceId) : null,
    backupName: state.backups[stage.stageId] ? findSourceName(state.backups[stage.stageId]) : null,
    alternativeNames: sourceIds.filter((sourceId) => sourceId !== stage.sourceId && findSourceCoverage(state, sourceId, stage.stageId) === 'documented').map(findSourceName),
  }));
}

function simulateLoss(state, { productId }, date) {
  const simulate = (event) => {
    const { stages, after, isDifferenceKnown, difference } = simulatePull(state, { ...WAITING, productId, event }, date);
    return { after, difference, isDifferenceKnown, stoppedIds: stages.filter(({ status }) => STOPPED_STATUSES.includes(status)).map(({ stageId }) => stageId) };
  };
  return { productId, name: findProduct(productId).name, limit: simulate('limit'), cancelled: simulate('cancelled') };
}

function describeRoi(state) {
  if (ROI_FIELDS.some((field) => state.roi[field] === null)) return null;
  const expenses = findRoiExpenses(state);
  const cost = expenses.subscriptions + expenses.api;
  return { inputs: state.roi, cost, isLowerBound: expenses.isLowerBound, result: calculateRoi(state.roi, cost, state.workingDays) };
}

function describeSession(state, date) {
  const estimate = estimateAgentRun(state.session, date, state.customPrices);
  const isComplete = estimate.run.cost !== null && !estimate.contextProblem && !estimate.subagentProblem;
  return { settings: state.session, model: findModel(state.session.modelId), estimate, isComplete, monthly: isComplete ? estimate.run.cost * state.session.sessionsPerMonth : null };
}

const isCustomized = (state, field) => JSON.stringify(state[field]) !== JSON.stringify(createState()[field]);

export function createReportData(state, date) {
  const stack = calculateStack(state);
  const hasStack = stack.lines.length > 0;
  const team = calculateTeam(state.team);
  return {
    state, date, stack, hasStack, isSample: state.isSample, annual: stack.monthly * MONTHS_PER_YEAR, creditTotal: stack.gross - stack.monthly,
    versions: { plans: CATALOG_VERIFIED, models: MODEL_PRICES_VERIFIED, cacheRules: CACHE_RULES_VERIFIED },
    costs: stack.lines.map((line) => describeCostLine(state, line)), benefits: findBenefits(state), overlaps: reviewSubscriptions(state), coverage: describeCoverage(state),
    losses: state.subscriptions.map((subscription) => simulateLoss(state, subscription, date)), simulation: state.pull ? simulatePull(state, state.pull, date) : null,
    optimizer: hasStack ? optimizeStack(state, date) : null, scenarios: state.scenarios.map((scenario) => evaluateScenario(state, scenario, date)),
    session: describeSession(state, date), token: { settings: state.token, model: findModel(state.token.modelId), ...estimateTokenCost(state.token, date, state.customPrices) },
    workflow: calculateWorkflow(state, date), roi: describeRoi(state), team: team.plans.length > 0 || team.apiCost > 0 ? team : null, snapshots: state.snapshots,
    hasOwnLabValues: ['session', 'token', 'workflow'].some((field) => isCustomized(state, field)),
  };
}

const findByType = ({ costs }, type) => costs.filter((cost) => cost.type === type);
export const listSubscriptions = (data) => findByType(data, 'subscription');
export const listApis = (data) => findByType(data, 'api');

const SECTIONS = [
  { id: 'stack', name: 'Current AI stack', isAvailable: ({ hasStack }) => hasStack },
  { id: 'expenses', name: 'Monthly and yearly expenses', isAvailable: ({ hasStack }) => hasStack },
  { id: 'subscriptions', name: 'Subscriptions', isAvailable: (data) => listSubscriptions(data).length > 0 },
  { id: 'api', name: 'API expenses', isAvailable: (data) => listApis(data).length > 0 },
  { id: 'benefits', name: 'Included benefits and credits', isAvailable: ({ benefits }) => benefits.length > 0 },
  { id: 'workflow', name: 'Workflow coverage', isAvailable: ({ hasStack, coverage }) => hasStack && coverage.length > 0 },
  { id: 'simulations', name: 'Pull the Plug simulations', isAvailable: ({ losses }) => losses.length > 0 },
  { id: 'optimizer', name: 'Budget Optimizer', isAvailable: ({ optimizer }) => optimizer !== null && optimizer.alternatives.length > 0 },
  { id: 'scenarios', name: 'Scenarios', isAvailable: ({ scenarios }) => scenarios.length > 0 },
  { id: 'labs', name: 'Agent, Token and Workflow Lab', isAvailable: ({ session, token, hasOwnLabValues, hasStack }) => (hasOwnLabValues || hasStack) && (session.isComplete || token.result.total !== null), isSuggested: ({ hasOwnLabValues }) => hasOwnLabValues },
  { id: 'roi', name: 'ROI calculation', isAvailable: ({ roi }) => roi !== null },
  { id: 'team', name: 'Team expenses', isAvailable: ({ team }) => team !== null },
  { id: 'history', name: 'Monthly spending history', isAvailable: ({ snapshots }) => snapshots.length > 0 },
  { id: 'assumptions', name: 'Assumptions, sources and limits', isAvailable: () => true },
];

export function listReportSections(data) {
  return SECTIONS.filter(({ isAvailable }) => isAvailable(data)).map(({ id, name, isSuggested }) => ({ id, name, isSuggested: isSuggested ? isSuggested(data) : true }));
}

export function listPotentialSavings({ state, benefits, optimizer, scenarios }, sectionIds) {
  const claims = benefits.filter(({ saving }) => saving > 0).map(({ title, saving }) => ({ sectionId: 'benefits', name: 'Claim your included API credit', detail: title, saving }));
  const cheapest = optimizer?.alternatives.find(({ strategyIds }) => strategyIds.includes('economy'));
  const economy = cheapest && cheapest.saving > UNCHANGED_LIMIT ? [{ sectionId: 'optimizer', name: 'Budget Optimizer, Economy', detail: 'Covers the work you need at the lowest price found', saving: cheapest.saving }] : [];
  const lower = scenarios.filter(({ isComparable, difference }) => isComparable && difference < -UNCHANGED_LIMIT)
    .map(({ scenario, difference }) => ({ sectionId: 'scenarios', name: nameScenario(scenario), detail: `Your assumption. ${describeScenario(state, scenario).join(' ')}`, saving: -difference }));
  return [...claims, ...economy, ...lower].filter(({ sectionId }) => sectionIds.includes(sectionId));
}

export function listSources(data, sectionIds) {
  const { costs, benefits, team, session, token, date, versions } = data;
  const includes = (...ids) => ids.some((id) => sectionIds.includes(id));
  const describeModel = ({ name, sources }) => ({ name: `${name} price`, url: sources?.[0], verified: versions.models });
  const describeCache = (model) => ({ name: `${model.name} cache rules`, url: findCachePolicy(model, date).sourceUrl, verified: versions.cacheRules });
  const entries = [
    ...(includes('stack', 'expenses', 'subscriptions', 'api') ? costs.filter(({ sourceUrl }) => sourceUrl).map(({ label, sourceUrl, verified }) => ({ name: label, url: sourceUrl, verified })) : []),
    ...(includes('benefits') ? benefits.map(({ productId, sourceUrl }) => ({ name: `${findProduct(productId).name} benefits`, url: sourceUrl, verified: versions.plans })) : []),
    ...(includes('team') ? (team?.plans ?? []).map(({ plan }) => ({ name: plan.name, url: plan.sourceUrl, verified: plan.verified })) : []),
    ...(includes('labs') ? [session.model, token.model].flatMap((model) => [describeModel(model), describeCache(model)]) : []),
  ].filter(({ url }) => url);
  return entries.filter(({ url }, index) => entries.findIndex((other) => other.url === url) === index);
}
