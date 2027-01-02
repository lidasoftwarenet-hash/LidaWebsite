import { calculatePlanPrice, changePlan, findModel } from './cost-engine.js';
import { API_CHANNELS, API_PROVIDERS, findEntryPlan, findPlan, findProduct, STAGES } from './plans.js';
import { EVENTS, LIMIT_FREQUENCIES, listFallbacks, listResponses } from './plug-simulator.js';

export const STORAGE_KEY = 'lida_ai_cost_lab_v1';
export const MAXIMUM_SCENARIOS = 2;
const SCHEMA_VERSION = 1;
const DEFAULT_MODEL = 'claude-sonnet-5-6';

export const FREQUENCIES = { daily: 'Use daily', weekly: 'Use weekly', rarely: 'Use rarely', unsure: 'Usage not sure' };
export const PAYERS = { me: 'I pay', employer: 'My employer pays' };
const THEMES = ['system', 'light', 'dark'];
const CUSTOM_PRICE_NAMES = ['input', 'cached', 'write', 'output'];
const LAB_IDS = ['subscription', 'token', 'agent', 'scenario'];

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
    subscriptions: [], apiSpending: [], assignments: {}, unneededStages: [], essentials: [], budget: null, pull: null, activeLab: 'agent',
    token: { modelId: DEFAULT_MODEL, inputTokens: 20_000, cachedTokens: 0, outputTokens: 1_000, requests: 100 },
    session: { modelId: DEFAULT_MODEL, startTokens: 20_000, growthTokens: 2_000, outputTokens: 500, calls: 50, cacheMissEvery: 0, isCached: true,
      retryPercent: 0, subagents: 0, subagentCalls: 20, sessionsPerMonth: 100 },
    customPrices: {}, breakEvenPlanId: 'claude-pro', allowanceUsage: 27, growthPercent: 10, scenarios: [],
  };
}

const createSubscription = (productId, planId, details = {}) => ({
  productId, planId, priceOverride: null, billing: 'monthly', frequency: 'unsure', payer: 'me', creditClaimed: false, ...details,
});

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

export function addScenario(state, templateId = 'blank') {
  if (state.scenarios.length >= MAXIMUM_SCENARIOS) return state;
  const number = Math.max(0, ...state.scenarios.map(({ id }) => id)) + 1;
  const scenario = { id: number, name: `Scenario ${number}`, planChanges: {}, apiMultiplier: 1, priceChangePercent: 0,
    ...TEMPLATE_CHANGES[templateId](state.subscriptions) };
  return { ...state, scenarios: [...state.scenarios, scenario] };
}

export function updateScenario(state, scenarioId, changes) {
  return { ...state, scenarios: state.scenarios.map((scenario) => (scenario.id === scenarioId ? { ...scenario, ...changes } : scenario)) };
}

function reconcile(state) {
  return { ...state, pull: state.pull && reconcilePull(state), scenarios: state.scenarios.map((scenario) => reconcileScenario(state, scenario)) };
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
  return { ...scenario, planChanges: Object.fromEntries(Object.entries(scenario.planChanges).filter(isPresent)) };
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
  const { productId, planId, priceOverride, billing, frequency, payer, creditClaimed } = asObject(source);
  const product = findProduct(productId);
  if (!product?.plans.some(({ id }) => id === planId)) return [];
  const plan = findPlan(planId);
  return [{
    productId, planId, priceOverride: readNumber(priceOverride, 'price', null),
    billing: billing === 'annual' && plan.annualPrice !== null ? 'annual' : 'monthly',
    frequency: chooseKey(frequency, FREQUENCIES, 'unsure'), payer: chooseKey(payer, PAYERS, 'me'),
    creditClaimed: creditClaimed === true && plan.includedApiCredit !== null,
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

function readScenario(source, index) {
  const { planChanges, apiMultiplier, priceChangePercent } = asObject(source);
  const isValidChange = ([productId, planId]) => planId === 'removed' || findProduct(productId)?.plans.some(({ id }) => id === planId);
  return {
    id: index + 1, name: `Scenario ${index + 1}`, planChanges: Object.fromEntries(Object.entries(asObject(planChanges)).filter(isValidChange)),
    apiMultiplier: readNumber(apiMultiplier, 'multiplier', 1), priceChangePercent: readNumber(priceChangePercent, 'priceChange', 0),
  };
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
  const assignments = Object.fromEntries(Object.entries(asObject(source.assignments))
    .filter(([stageId, sourceId]) => STAGES.some(({ id }) => id === stageId) && typeof sourceId === 'string'));
  return reconcile({
    ...defaults,
    mode: chooseItem(source.mode, ['simple', 'advanced'], 'simple'), theme: chooseItem(source.theme, THEMES, 'dark'), isSample: source.isSample === true,
    subscriptions: removeDuplicates(asArray(source.subscriptions).flatMap(readSubscription), 'productId'),
    apiSpending: removeDuplicates(asArray(source.apiSpending).flatMap(readApiEntry), 'provider'),
    assignments, unneededStages: readStageIds(source.unneededStages), essentials: readStageIds(source.essentials),
    budget: readNumber(source.budget, 'price', null), pull: readPull(source.pull), activeLab: chooseItem(source.activeLab, LAB_IDS, 'agent'),
    token: { modelId: readModel(source.token), ...readFields(source.token, defaults.token,
      { inputTokens: 'tokens', cachedTokens: 'tokens', outputTokens: 'tokens', requests: 'requests' }) },
    session: { modelId: readModel(source.session), isCached: asObject(source.session).isCached !== false, ...readFields(source.session, defaults.session,
      { startTokens: 'tokens', growthTokens: 'tokens', outputTokens: 'tokens', calls: 'calls', cacheMissEvery: 'missInterval',
        retryPercent: 'percent', subagents: 'subagents', subagentCalls: 'calls', sessionsPerMonth: 'sessions' }) },
    customPrices: readCustomPrices(source.customPrices),
    breakEvenPlanId: findPlan(source.breakEvenPlanId)?.monthlyPrice > 0 ? source.breakEvenPlanId : defaults.breakEvenPlanId,
    allowanceUsage: readNumber(source.allowanceUsage, 'price', defaults.allowanceUsage) ?? defaults.allowanceUsage,
    growthPercent: readNumber(source.growthPercent, 'growth', defaults.growthPercent),
    scenarios: asArray(source.scenarios).slice(0, MAXIMUM_SCENARIOS).map(readScenario),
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
