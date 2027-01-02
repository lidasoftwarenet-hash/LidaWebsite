import { addSnapshot, MAXIMUM_SNAPSHOTS } from './checkup.js';
import { calculatePlanPrice, changePlan, createApiSourceId, createSubscription, findModel } from './cost-engine.js';
import { API_CHANNELS, API_PROVIDERS, createCustomProductId, findEntryPlan, findPlan, findProduct, findProductByName, isCustomProduct, STAGES } from './plans.js';
import { EVENTS, LIMIT_FREQUENCIES, listFallbacks, listResponses } from './plug-simulator.js';
import { createRoi, ROI_FIELDS } from './roi.js';
import { createTeam, createTeamEntry } from './team.js';
import { findTeamPlan, hasAnnualBilling, hasMonthlyBilling } from './team-plans.js';
import { createWorkflow, WORK_SIZES, WORKFLOW_STAGES } from './workflow.js';

export const STORAGE_KEY = 'lida_ai_cost_lab_v1';
export const MAXIMUM_SCENARIOS = 10;
export const MAXIMUM_CUSTOM_TOOLS = 6;
export const MAXIMUM_COMPARED_MODELS = 6;
export const SCENARIO_NAME_LENGTH = 40;
export const SCHEMA_VERSION = 1;
const MAXIMUM_BENEFITS = 20;
const MAXIMUM_IDENTIFIER_LENGTH = 60;
const DEFAULT_MODEL = 'claude-sonnet-5-6';

export const FREQUENCIES = { daily: 'Use daily', weekly: 'Use weekly', rarely: 'Use rarely', unsure: 'Usage not sure' };
export const PAYERS = { me: 'I pay', employer: 'My employer pays' };
const THEMES = ['system', 'light', 'dark'];
const CUSTOM_PRICE_NAMES = ['input', 'cached', 'write', 'output'];
const LAB_IDS = ['agent', 'token', 'workflow', 'optimizer', 'subscription', 'scenario', 'roi', 'team', 'checkup'];

export const NUMBER_LIMITS = {
  price: { minimum: 0, maximum: 100_000, isOptional: true },
  tokens: { minimum: 0, maximum: 2_000_000, isInteger: true },
  requests: { minimum: 1, maximum: 10_000_000, isInteger: true },
  calls: { minimum: 1, maximum: 2_000, isInteger: true },
  sessions: { minimum: 0, maximum: 100_000, isInteger: true },
  missInterval: { minimum: 0, maximum: 2_000, isInteger: true },
  subagents: { minimum: 0, maximum: 50, isInteger: true },
  percent: { minimum: 0, maximum: 100 },
  growth: { minimum: 0, maximum: 50 },
  priceChange: { minimum: -50, maximum: 200 },
  multiplier: { minimum: 0, maximum: 20 },
  trim: { minimum: 0, maximum: 2_000_000, isInteger: true },
  workingDays: { minimum: 1, maximum: 31, isInteger: true },
  charges: { minimum: 0, maximum: 100_000 },
  tasks: { minimum: 0, maximum: 100_000, isInteger: true },
  optionalTasks: { minimum: 0, maximum: 100_000, isInteger: true, isOptional: true },
  minutes: { minimum: 0, maximum: 1_000, isOptional: true },
  developers: { minimum: 1, maximum: 1_000, isInteger: true },
  seats: { minimum: 0, maximum: 1_000, isInteger: true },
  optionalSessions: { minimum: 0, maximum: 100_000, isInteger: true, isOptional: true },
  optionalCalls: { minimum: 1, maximum: 2_000, isInteger: true, isOptional: true },
  optionalDevelopers: { minimum: 1, maximum: 1_000, isInteger: true, isOptional: true },
};

const GROUPED_NUMBER = /^-?\d{1,3}(,\d{3})+(\.\d+)?$/;
const removeThousandsSeparators = (text) => (GROUPED_NUMBER.test(text) ? text.replaceAll(',', '') : text);

export function parseNumber(text, limitName) {
  const { minimum, maximum, isInteger = false, isOptional = false } = NUMBER_LIMITS[limitName];
  const trimmed = removeThousandsSeparators(String(text).trim());
  if (trimmed === '') return isOptional ? { value: null, problem: null } : { value: null, problem: 'Enter a number.' };
  const value = Number(trimmed);
  if (!Number.isFinite(value)) return { value: null, problem: 'Enter a number.' };
  if (isInteger && !Number.isInteger(value)) return { value: null, problem: 'Enter a whole number.' };
  if (value < minimum || value > maximum) {
    return { value: null, problem: `Enter a value from ${minimum.toLocaleString('en-US')} to ${maximum.toLocaleString('en-US')}.` };
  }
  return { value, problem: null };
}

export function createState() {
  return {
    schemaVersion: SCHEMA_VERSION, mode: 'simple', theme: 'dark', isSample: false,
    subscriptions: [], apiSpending: [], assignments: {}, unneededStages: [], essentials: [], backups: {}, lockedTools: [], budget: null, pull: null, activeLab: 'agent', workingDays: 21,
    token: { modelId: DEFAULT_MODEL, inputTokens: 20_000, cachedTokens: 0, writtenTokens: 0, outputTokens: 1_000, reasoningTokens: 0, requests: 100 }, comparedModelIds: [],
    session: { modelId: DEFAULT_MODEL, startTokens: 20_000, growthTokens: 2_000, outputTokens: 500, calls: 50, cacheMissEvery: 0, isCached: true,
      retryPercent: 0, trimAtTokens: 0, subagents: 0, subagentCalls: 20, subagentModelId: null, sessionsPerMonth: 100 },
    customPrices: {}, breakEvenPlanId: 'claude-pro', allowanceUsage: 27, growthPercent: 10, scenarios: [],
    offer: { isAnnual: false, discountPercent: 0, extraCharges: 0, usesCredit: false },
    optimizer: { allowsNewTools: true, allowsFreePlans: false, keepsDailyPlans: true, needsBackup: false },
    workflow: createWorkflow(), roi: createRoi(), team: createTeam(), snapshots: [],
  };
}

export function createSampleState(current) {
  return {
    ...createState(), mode: current.mode, theme: current.theme, isSample: true,
    subscriptions: [
      createSubscription('claude', 'claude-max', { frequency: 'daily' }),
      createSubscription('chatgpt', 'chatgpt-plus', { frequency: 'weekly' }),
      createSubscription('copilot', 'copilot-pro', { frequency: 'daily' }),
    ],
    apiSpending: [{ provider: 'Anthropic', amount: 80, channel: 'direct' }],
    essentials: ['agent'], budget: 250,
  };
}

export function addSubscription(state, productId) {
  const product = findProduct(productId);
  if (!product || state.subscriptions.some((subscription) => subscription.productId === productId)) return state;
  return { ...state, subscriptions: [...state.subscriptions, createSubscription(productId, findEntryPlan(product).id)] };
}

export function addCustomTool(state, name) {
  const reject = (problem) => ({ state: null, problem });
  const knownProduct = findProductByName(name);
  if (knownProduct) return reject(`${knownProduct.name} is already in the list. Add it there to get its plans and prices.`);
  const productId = createCustomProductId(name);
  if (!productId) return reject('Use 1 to 24 letters, numbers, spaces or + . _ - and start with a letter or number.');
  const customIds = state.subscriptions.filter((subscription) => isCustomProduct(subscription.productId)).map((subscription) => subscription.productId.toLowerCase());
  if (customIds.includes(productId.toLowerCase())) return reject('You already added a tool with this name.');
  if (customIds.length >= MAXIMUM_CUSTOM_TOOLS) return reject(`You can add up to ${MAXIMUM_CUSTOM_TOOLS} of your own tools.`);
  return { state: { ...state, subscriptions: [...state.subscriptions, createSubscription(productId, findProduct(productId).plans[0].id)] }, problem: null };
}

export function updateCustomPrice(state, modelId, priceName, price) {
  const { [modelId]: previousPrices, ...otherModels } = state.customPrices;
  const { [priceName]: _previousPrice, ...otherPrices } = previousPrices ?? {};
  const prices = price === null ? otherPrices : { ...otherPrices, [priceName]: price };
  return { ...state, customPrices: Object.keys(prices).length > 0 ? { ...otherModels, [modelId]: prices } : otherModels };
}

export function removeCustomPrices(state, modelId) {
  const { [modelId]: _previousPrices, ...customPrices } = state.customPrices;
  return { ...state, customPrices };
}

export function removeSource(state, sourceId) {
  return reconcile({
    ...state,
    subscriptions: state.subscriptions.filter(({ productId }) => productId !== sourceId),
    apiSpending: state.apiSpending.filter(({ provider }) => `api:${provider}` !== sourceId),
    pull: state.pull?.productId === sourceId ? null : state.pull,
  });
}

export function updateSubscription(state, productId, changes) {
  return reconcile({ ...state, subscriptions: state.subscriptions.map((subscription) => {
    if (subscription.productId !== productId) return subscription;
    const updated = changes.planId ? changePlan(subscription, changes.planId) : subscription;
    return { ...updated, ...changes };
  }) });
}

export function addApiProvider(state, provider) {
  if (state.apiSpending.some((entry) => entry.provider === provider)) return state;
  return { ...state, apiSpending: [...state.apiSpending, { provider, amount: null, channel: 'unsure' }] };
}

export function updateApiSpending(state, provider, changes) {
  return { ...state, apiSpending: state.apiSpending.map((entry) => (entry.provider === provider ? { ...entry, ...changes } : entry)) };
}

export function changeNeed(state, stageId, isNeeded) {
  const otherStages = state.unneededStages.filter((unneededId) => unneededId !== stageId);
  return { ...state, unneededStages: isNeeded ? otherStages : [...otherStages, stageId] };
}

export function assignSource(state, stageId, sourceId) {
  return { ...state, assignments: { ...state.assignments, [stageId]: sourceId } };
}

export function changeBackup(state, stageId, sourceId) {
  const { [stageId]: _previousSource, ...otherBackups } = state.backups;
  return { ...state, backups: sourceId === 'none' ? otherBackups : { ...otherBackups, [stageId]: sourceId } };
}

const toggleItem = (items, item, isIncluded) => (isIncluded ? [...items.filter((other) => other !== item), item] : items.filter((other) => other !== item));

export const changeLock = (state, productId, isLocked) => ({ ...state, lockedTools: toggleItem(state.lockedTools, productId, isLocked) });

export const changeComparedModel = (state, modelId, isIncluded) => ({ ...state, comparedModelIds: toggleItem(state.comparedModelIds, modelId, isIncluded).slice(-MAXIMUM_COMPARED_MODELS) });

export function changeWorkflowStage(state, stageId, changes) {
  const { stages } = state.workflow;
  return { ...state, workflow: { ...state.workflow, stages: { ...stages, [stageId]: { ...stages[stageId], ...changes } } } };
}

export const changeRoutedStage = (state, stageId, isRouted) => ({ ...state, workflow: { ...state.workflow, routedStages: toggleItem(state.workflow.routedStages, stageId, isRouted) } });

export const updateTeam = (state, changes) => ({ ...state, team: { ...state.team, ...changes } });

export function addTeamPlan(state, planId) {
  if (state.team.plans.some((entry) => entry.planId === planId)) return state;
  return updateTeam(state, { plans: [...state.team.plans, createTeamEntry(planId, state.team.developers)] });
}

export const removeTeamPlan = (state, planId) => updateTeam(state, {
  plans: state.team.plans.filter((entry) => entry.planId !== planId), claimedCredits: toggleItem(state.team.claimedCredits, planId, false),
});

export const updateTeamPlan = (state, planId, changes) => updateTeam(state, { plans: state.team.plans.map((entry) => (entry.planId === planId ? { ...entry, ...changes } : entry)) });

export const changeTeamClaim = (state, planId, isClaimed) => updateTeam(state, { claimedCredits: toggleItem(state.team.claimedCredits, planId, isClaimed) });

export const saveSnapshot = (state, snapshot) => ({ ...state, snapshots: addSnapshot(state.snapshots, snapshot) });

export function startPull(state, productId) {
  return reconcile({ ...state, pull: { productId, event: 'limit', response: 'wait', fallbackProductId: null, limitFrequency: 'unsure', extraCost: null, usesLabEstimate: false } });
}

export function updatePull(state, changes) {
  return reconcile({ ...state, pull: { ...state.pull, ...changes } });
}

export const SCENARIO_TEMPLATES = {
  blank: 'Start from today',
  doubleApi: 'Double the API usage',
  priceRise: 'Raise plan prices by 20%',
  dropLargest: 'Drop the most expensive plan',
};
const TEMPLATE_CHANGES = {
  blank: () => ({}),
  doubleApi: () => ({ apiMultiplier: 2 }),
  priceRise: () => ({ priceChangePercent: 20 }),
  dropLargest: (subscriptions) => {
    const [largest] = subscriptions.filter(({ payer }) => payer === 'me')
      .sort((first, second) => (calculatePlanPrice(second).amount ?? 0) - (calculatePlanPrice(first).amount ?? 0));
    return largest ? { planChanges: { [largest.productId]: 'removed' } } : {};
  },
};

export const createScenario = (number, details = {}) => ({
  name: `Scenario ${number}`, planChanges: {}, addedPlans: {}, apiMultiplier: 1, priceChangePercent: 0, unavailableId: null,
  session: { modelId: null, isCached: null, calls: null, sessionsPerMonth: null }, workflowModelId: null, developers: null, ...details, id: number,
});

const findNextNumber = ({ scenarios }) => Math.max(0, ...scenarios.map(({ id }) => id)) + 1;

export function addScenario(state, templateId = 'blank') {
  return addScenarioWith(state, TEMPLATE_CHANGES[templateId](state.subscriptions));
}

export function addScenarioWith(state, details) {
  if (state.scenarios.length >= MAXIMUM_SCENARIOS) return state;
  return { ...state, scenarios: [...state.scenarios, createScenario(findNextNumber(state), details)] };
}

export function duplicateScenario(state, scenarioId) {
  const original = state.scenarios.find(({ id }) => id === scenarioId);
  return addScenarioWith(state, { ...original, name: `${original.name} copy`.slice(0, SCENARIO_NAME_LENGTH) });
}

export function updateScenario(state, scenarioId, changes) {
  return { ...state, scenarios: state.scenarios.map((scenario) => (scenario.id === scenarioId ? { ...scenario, ...changes } : scenario)) };
}

function reconcile(state) {
  const sourceIds = [...state.subscriptions.map(({ productId }) => productId), ...state.apiSpending.map(({ provider }) => createApiSourceId(provider))];
  return {
    ...state, pull: state.pull && reconcilePull(state), scenarios: state.scenarios.map((scenario) => reconcileScenario(state, scenario)),
    lockedTools: state.lockedTools.filter((productId) => sourceIds.includes(productId)),
    backups: Object.fromEntries(Object.entries(state.backups).filter(([, sourceId]) => sourceIds.includes(sourceId))),
  };
}

function reconcilePull(state) {
  const { pull } = state;
  if (!state.subscriptions.some(({ productId }) => productId === pull.productId)) return null;
  const fallbacks = listFallbacks(state, pull.productId);
  const hasFallback = fallbacks.some(({ productId }) => productId === pull.fallbackProductId);
  const updated = { ...pull, fallbackProductId: hasFallback ? pull.fallbackProductId : fallbacks[0]?.productId ?? null };
  return listResponses(state, updated).includes(updated.response) ? updated : { ...updated, response: 'wait' };
}

function reconcileScenario(state, scenario) {
  const isPresent = ([productId]) => state.subscriptions.some((subscription) => subscription.productId === productId);
  return {
    ...scenario, planChanges: Object.fromEntries(Object.entries(scenario.planChanges).filter(isPresent)),
    addedPlans: Object.fromEntries(Object.entries(scenario.addedPlans).filter((entry) => !isPresent(entry))),
    unavailableId: isPresent([scenario.unavailableId]) ? scenario.unavailableId : null,
  };
}

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const asObject = (value) => (isObject(value) ? value : {});
const asArray = (value) => (Array.isArray(value) ? value : []);
const chooseKey = (value, choices, fallback) => (typeof value === 'string' && Object.hasOwn(choices, value) ? value : fallback);
const chooseItem = (value, choices, fallback) => (choices.includes(value) ? value : fallback);
const removeDuplicates = (items, property) => items.filter((item, index) => items.findIndex((other) => other[property] === item[property]) === index);

const readStageIds = (values) => STAGES.map(({ id }) => id).filter((id) => asArray(values).includes(id));

function readNumber(value, limitName, fallback) {
  if (value === null && NUMBER_LIMITS[limitName].isOptional) return null;
  if (typeof value !== 'number') return fallback;
  const { value: parsed, problem } = parseNumber(value, limitName);
  return problem ? fallback : parsed;
}

function readSubscription(source) {
  const { productId, planId, priceOverride, billing, frequency, payer, creditClaimed, customStages } = asObject(source);
  const product = findProduct(productId);
  if (!product?.plans.some(({ id }) => id === planId)) return [];
  const plan = findPlan(planId);
  return [{
    productId, planId, priceOverride: readNumber(priceOverride, 'price', null),
    billing: billing === 'annual' && plan.annualPrice !== null ? 'annual' : 'monthly',
    frequency: chooseKey(frequency, FREQUENCIES, 'unsure'), payer: chooseKey(payer, PAYERS, 'me'),
    creditClaimed: creditClaimed === true && plan.includedApiCredit !== null, customStages: isCustomProduct(productId) ? readStageIds(customStages) : [],
  }];
}

function readApiEntry(source) {
  const { provider, amount, channel } = asObject(source);
  if (!API_PROVIDERS.some(({ name }) => name === provider)) return [];
  return [{ provider, amount: readNumber(amount, 'price', null), channel: chooseKey(channel, API_CHANNELS, 'unsure') }];
}

function readPull(source) {
  if (!isObject(source) || !findProduct(source.productId)) return null;
  return {
    productId: source.productId, event: chooseKey(source.event, EVENTS, 'limit'), response: chooseItem(source.response, ['wait', 'switch', 'pay', 'upgrade'], 'wait'),
    fallbackProductId: findProduct(source.fallbackProductId)?.id ?? null, limitFrequency: chooseKey(source.limitFrequency, LIMIT_FREQUENCIES, 'unsure'),
    extraCost: readNumber(source.extraCost, 'price', null), usesLabEstimate: source.usesLabEstimate === true,
  };
}

const readModelId = (modelId) => (findModel(modelId) ? modelId : null);
const readFlag = (value) => (typeof value === 'boolean' ? value : null);

function readScenario(source, index) {
  const { name, planChanges, addedPlans, apiMultiplier, priceChangePercent, unavailableId, session, workflowModelId, developers } = asObject(source);
  const { modelId, isCached, calls, sessionsPerMonth } = asObject(session);
  const isKnownPlan = ([productId, planId]) => findProduct(productId)?.plans.some(({ id }) => id === planId);
  const filterPlans = (plans, isValid) => Object.fromEntries(Object.entries(asObject(plans)).filter(isValid));
  return createScenario(index + 1, {
    name: typeof name === 'string' ? name.slice(0, SCENARIO_NAME_LENGTH) : `Scenario ${index + 1}`,
    planChanges: filterPlans(planChanges, (entry) => entry[1] === 'removed' || isKnownPlan(entry)),
    addedPlans: filterPlans(addedPlans, (entry) => !isCustomProduct(entry[0]) && isKnownPlan(entry)),
    apiMultiplier: readNumber(apiMultiplier, 'multiplier', 1), priceChangePercent: readNumber(priceChangePercent, 'priceChange', 0),
    unavailableId: findProduct(unavailableId)?.id ?? null, workflowModelId: readModelId(workflowModelId), developers: readNumber(developers, 'optionalDevelopers', null),
    session: { modelId: readModelId(modelId), isCached: readFlag(isCached), calls: readNumber(calls, 'optionalCalls', null), sessionsPerMonth: readNumber(sessionsPerMonth, 'optionalSessions', null) },
  });
}

function readFlags(source, fallback) {
  return Object.fromEntries(Object.entries(fallback).map(([name, value]) => [name, readFlag(asObject(source)[name]) ?? value]));
}

function readWorkflow(source) {
  const defaults = createWorkflow();
  const { stages, routeModelId, routedStages } = asObject(source);
  const readStage = ({ id }) => {
    const { isActive, runsOn, modelId, size, tasks } = asObject(asObject(stages)[id]);
    const fallback = defaults.stages[id];
    return [id, {
      isActive: readFlag(isActive), runsOn: ['board', 'api'].includes(runsOn) ? runsOn : findProduct(runsOn)?.id ?? 'board', modelId: readModelId(modelId) ?? fallback.modelId,
      size: chooseKey(size, WORK_SIZES, fallback.size), tasks: readNumber(tasks, 'tasks', fallback.tasks),
    }];
  };
  return {
    stages: Object.fromEntries(WORKFLOW_STAGES.map(readStage)), routeModelId: readModelId(routeModelId),
    routedStages: WORKFLOW_STAGES.map(({ id }) => id).filter((id) => asArray(routedStages).includes(id)),
  };
}

function readRoi(source) {
  const values = asObject(source);
  const minutesAndTasks = ROI_FIELDS.map((field) => [field, readNumber(values[field], findRoiLimit(field), null)]);
  return { ...Object.fromEntries(minutesAndTasks), subscriptionCost: readNumber(values.subscriptionCost, 'price', null), apiCost: readNumber(values.apiCost, 'price', null) };
}

export function findRoiLimit(field) {
  if (field === 'tasks') return 'optionalTasks';
  return field === 'hourlyValue' ? 'price' : 'minutes';
}

function readSeatPrices({ seats }, source) {
  return Object.fromEntries(seats.map(({ id }) => [id, readNumber(asObject(source)[id], 'price', null)]).filter(([, price]) => price !== null));
}

function readTeamEntry(source) {
  const { planId, billing, seats, seatPrices } = asObject(source);
  const plan = findTeamPlan(planId);
  if (!plan) return [];
  const canChoose = { monthly: hasMonthlyBilling(plan), annual: hasAnnualBilling(plan) };
  return [{
    planId, seatPrices: readSeatPrices(plan, seatPrices), billing: canChoose[chooseItem(billing, ['monthly', 'annual'], 'monthly')] ? chooseItem(billing, ['monthly', 'annual'], 'monthly') : createTeamEntry(planId, 0).billing,
    seats: Object.fromEntries(plan.seats.map(({ id }) => [id, readNumber(asObject(seats)[id], 'seats', 0)])),
  }];
}

function readTeam(source) {
  const defaults = createTeam();
  const { developers, plans, apiSpending, claimedCredits, heavyDevelopers, heavySharePercent } = asObject(source);
  const entries = removeDuplicates(asArray(plans).flatMap(readTeamEntry), 'planId');
  return {
    developers: readNumber(developers, 'developers', defaults.developers), plans: entries,
    apiSpending: Object.fromEntries(Object.keys(defaults.apiSpending).map((provider) => [provider, readNumber(asObject(apiSpending)[provider], 'price', 0) ?? 0])),
    claimedCredits: entries.map(({ planId }) => planId).filter((planId) => asArray(claimedCredits).includes(planId)),
    heavyDevelopers: readNumber(heavyDevelopers, 'seats', defaults.heavyDevelopers), heavySharePercent: readNumber(heavySharePercent, 'percent', defaults.heavySharePercent),
  };
}

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE_PATTERN = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const isCalendarDate = (date) => typeof date === 'string' && DATE_PATTERN.test(date);
const readAmount = (value) => (Number.isFinite(value) ? value : null);

function readSnapshotTool(source) {
  const { productId, planId, frequency, payer, amount, listPrice } = asObject(source);
  if (!findProduct(productId)?.plans.some(({ id }) => id === planId)) return [];
  return [{ productId, planId, frequency: chooseKey(frequency, FREQUENCIES, 'unsure'), payer: chooseKey(payer, PAYERS, 'me'), amount: readAmount(amount), listPrice: readAmount(listPrice) }];
}

function readSnapshot(source) {
  const { month, takenOn, planPricesVerified, modelPricesVerified, monthly, apiMonthly, isLowerBound, budget, sessionMonthly, tools, benefitIds } = asObject(source);
  const hasDates = [takenOn, planPricesVerified, modelPricesVerified].every(isCalendarDate);
  if (typeof month !== 'string' || !MONTH_PATTERN.test(month) || !hasDates || !Number.isFinite(monthly)) return [];
  return [{
    month, takenOn, planPricesVerified, modelPricesVerified, monthly, apiMonthly: readAmount(apiMonthly) ?? 0, isLowerBound: isLowerBound === true, budget: readAmount(budget), sessionMonthly: readAmount(sessionMonthly),
    tools: removeDuplicates(asArray(tools).flatMap(readSnapshotTool), 'productId'),
    benefitIds: asArray(benefitIds).filter((id) => typeof id === 'string' && id.length <= MAXIMUM_IDENTIFIER_LENGTH).slice(0, MAXIMUM_BENEFITS),
  }];
}

function readCustomPrices(source) {
  const readPrices = (prices) => Object.fromEntries(CUSTOM_PRICE_NAMES
    .map((priceName) => [priceName, readNumber(asObject(prices)[priceName], 'price', null)])
    .filter(([, price]) => price !== null));
  return Object.fromEntries(Object.entries(asObject(source))
    .filter(([modelId]) => findModel(modelId))
    .map(([modelId, prices]) => [modelId, readPrices(prices)])
    .filter(([, prices]) => Object.keys(prices).length > 0));
}

export function sanitizeState(source) {
  const defaults = createState();
  if (!isObject(source) || source.schemaVersion !== SCHEMA_VERSION) return defaults;
  const readFields = (values, fallback, limitNames) => Object.fromEntries(Object.entries(limitNames)
    .map(([field, limitName]) => [field, readNumber(asObject(values)[field], limitName, fallback[field])]));
  const readModel = (values) => (findModel(asObject(values).modelId) ? values.modelId : DEFAULT_MODEL);
  const readStageSources = (values) => Object.fromEntries(Object.entries(asObject(values))
    .filter(([stageId, sourceId]) => STAGES.some(({ id }) => id === stageId) && typeof sourceId === 'string'));
  return reconcile({
    ...defaults,
    mode: chooseItem(source.mode, ['simple', 'advanced'], 'simple'), theme: chooseItem(source.theme, THEMES, 'dark'), isSample: source.isSample === true,
    subscriptions: removeDuplicates(asArray(source.subscriptions).flatMap(readSubscription), 'productId'),
    apiSpending: removeDuplicates(asArray(source.apiSpending).flatMap(readApiEntry), 'provider'),
    assignments: readStageSources(source.assignments), backups: readStageSources(source.backups), lockedTools: asArray(source.lockedTools).filter((productId) => findProduct(productId)),
    workingDays: readNumber(source.workingDays, 'workingDays', defaults.workingDays), unneededStages: readStageIds(source.unneededStages), essentials: readStageIds(source.essentials),
    budget: readNumber(source.budget, 'price', null), pull: readPull(source.pull), activeLab: chooseItem(source.activeLab, LAB_IDS, 'agent'),
    token: { modelId: readModel(source.token), ...readFields(source.token, defaults.token,
      { inputTokens: 'tokens', cachedTokens: 'tokens', writtenTokens: 'tokens', outputTokens: 'tokens', reasoningTokens: 'tokens', requests: 'requests' }) },
    comparedModelIds: [...new Set(asArray(source.comparedModelIds))].filter(findModel).slice(0, MAXIMUM_COMPARED_MODELS),
    session: { modelId: readModel(source.session), isCached: asObject(source.session).isCached !== false, subagentModelId: readModelId(asObject(source.session).subagentModelId), ...readFields(source.session, defaults.session,
      { startTokens: 'tokens', growthTokens: 'tokens', outputTokens: 'tokens', calls: 'calls', cacheMissEvery: 'missInterval',
        retryPercent: 'percent', trimAtTokens: 'trim', subagents: 'subagents', subagentCalls: 'calls', sessionsPerMonth: 'sessions' }) },
    customPrices: readCustomPrices(source.customPrices),
    breakEvenPlanId: findPlan(source.breakEvenPlanId)?.monthlyPrice > 0 ? source.breakEvenPlanId : defaults.breakEvenPlanId,
    allowanceUsage: readNumber(source.allowanceUsage, 'price', defaults.allowanceUsage) ?? defaults.allowanceUsage,
    growthPercent: readNumber(source.growthPercent, 'growth', defaults.growthPercent),
    scenarios: asArray(source.scenarios).slice(0, MAXIMUM_SCENARIOS).map(readScenario),
    offer: { ...readFlags(source.offer, { isAnnual: false, usesCredit: false }), ...readFields(source.offer, defaults.offer, { discountPercent: 'percent', extraCharges: 'charges' }) },
    optimizer: readFlags(source.optimizer, defaults.optimizer), workflow: readWorkflow(source.workflow), roi: readRoi(source.roi), team: readTeam(source.team),
    snapshots: removeDuplicates(asArray(source.snapshots).flatMap(readSnapshot), 'month').sort((first, second) => first.month.localeCompare(second.month)).slice(-MAXIMUM_SNAPSHOTS),
  });
}

export function readSavedState(storage) {
  let text;
  try {
    text = storage.getItem(STORAGE_KEY);
  } catch {
    return { state: createState(), isRemembered: false, problem: 'This browser blocks storage, so your stack cannot be saved.' };
  }
  if (text === null) return { state: createState(), isRemembered: false, problem: null };
  try {
    const source = JSON.parse(text);
    if (source?.schemaVersion !== SCHEMA_VERSION) throw new SyntaxError('Unsupported saved data version');
    return { state: sanitizeState(source), isRemembered: true, problem: null };
  } catch {
    return { state: createState(), isRemembered: false, problem: 'Your saved stack could not be read. It is still on this device until you save again or delete it.' };
  }
}

export function saveState(storage, state) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function deleteSavedState(storage) {
  try {
    storage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
