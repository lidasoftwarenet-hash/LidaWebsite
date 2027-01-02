import { models } from '../ai-selector/data.js';
import { active, quote } from '../ai-selector/engine.js';
import { findCachePolicy, isCachingSupported } from './cache-rules.js';
import { API_CHANNELS, CATALOG_VERIFIED, findPlan, findPlanCoverage, findProduct, isCustomProduct, nameSubscription, STAGES } from './plans.js';

export const MONTHS_PER_YEAR = 12;
const TOKENS_PER_MILLION = 1_000_000;
const PERCENT = 100;
const FREQUENCY_ORDER = { daily: 0, weekly: 1, unsure: 2, rarely: 3 };

export const availableModels = models.filter(active);
export const findModel = (modelId) => availableModels.find(({ id }) => id === modelId) ?? null;
export const listNeededStages = ({ unneededStages }) => STAGES.filter(({ id }) => !unneededStages.includes(id));
export const createApiSourceId = (provider) => `api:${provider}`;

export function calculatePlanPrice(subscription, priceMultiplier = 1) {
  if (subscription.priceOverride !== null) return { amount: subscription.priceOverride * priceMultiplier, kind: 'entered' };
  const plan = findPlan(subscription.planId);
  if (plan.monthlyPrice === null) return { amount: null, kind: 'unknown' };
  const isAnnual = subscription.billing === 'annual' && plan.annualPrice !== null;
  const amount = isAnnual ? plan.annualPrice / MONTHS_PER_YEAR : plan.monthlyPrice;
  return { amount: amount * priceMultiplier, kind: 'documented' };
}

export function findEligibleApiSpend(apiSpending, provider) {
  return apiSpending
    .filter((entry) => entry.provider === provider && entry.channel === 'direct' && entry.amount !== null)
    .reduce((sum, { amount }) => sum + amount, 0);
}

export function calculateCreditSaving(subscription, apiSpending) {
  const credit = findPlan(subscription.planId).includedApiCredit;
  return credit ? Math.min(credit.amount, findEligibleApiSpend(apiSpending, credit.provider)) : 0;
}

export function calculateStack({ subscriptions, apiSpending, priceMultiplier = 1 }) {
  const planLines = subscriptions.map((subscription) => {
    const product = findProduct(subscription.productId);
    const { amount, kind } = calculatePlanPrice(subscription, priceMultiplier);
    return {
      id: product.id, label: nameSubscription(subscription), amount, kind, payer: subscription.payer,
      sourceUrl: kind === 'documented' ? product.sourceUrl : null, verified: kind === 'documented' ? CATALOG_VERIFIED : null,
    };
  });
  const apiLines = apiSpending.map(({ provider, amount }) => ({
    id: createApiSourceId(provider), label: provider === 'Other API' ? provider : `${provider} API`, amount,
    kind: amount === null ? 'unknown' : 'entered', payer: 'me', sourceUrl: null, verified: null,
  }));
  const creditLines = subscriptions.filter(({ creditClaimed }) => creditClaimed)
    .map((subscription) => ({ subscription, saving: calculateCreditSaving(subscription, apiSpending) }))
    .filter(({ saving }) => saving > 0)
    .map(({ subscription, saving }) => ({
      id: `credit:${subscription.productId}`, label: `Included API credit from ${findProduct(subscription.productId).name}`, amount: -saving,
      kind: 'claimed', payer: 'me', sourceUrl: findPlan(subscription.planId).includedApiCredit.termsUrl, verified: CATALOG_VERIFIED,
    }));
  const lines = [...planLines, ...apiLines, ...creditLines];
  const personalLines = lines.filter(({ payer }) => payer === 'me');
  const sumKnown = (items) => items.reduce((sum, { amount }) => sum + (amount ?? 0), 0);
  const unknownCount = personalLines.filter(({ amount }) => amount === null).length;
  return {
    lines, unknownCount, monthly: sumKnown(personalLines), gross: sumKnown(personalLines.filter(({ kind }) => kind !== 'claimed')), isLowerBound: unknownCount > 0,
    employerMonthly: sumKnown(lines.filter(({ payer }) => payer === 'employer')),
  };
}

export function listMissingPrices(stack) {
  return calculateStack(stack).lines.filter(({ payer, amount }) => payer === 'me' && amount === null).map(({ id }) => id);
}

export function canCompareScenario(stack, scenario) {
  const missingToday = listMissingPrices(stack);
  const missingLater = new Set(listMissingPrices(applyScenario(stack, scenario)));
  const isSameSet = missingToday.length === missingLater.size && missingToday.every((sourceId) => missingLater.has(sourceId));
  const hasMissingApi = missingToday.some((sourceId) => sourceId.startsWith(createApiSourceId('')));
  const hasMissingPlan = missingToday.some((sourceId) => !sourceId.startsWith(createApiSourceId('')));
  return isSameSet && !(hasMissingApi && scenario.apiMultiplier !== 1) && !(hasMissingPlan && scenario.priceChangePercent !== 0);
}

export function findSubscriptionCoverage({ productId, planId, customStages }, stageId) {
  if (isCustomProduct(productId)) return customStages.includes(stageId) ? 'documented' : 'unconfirmed';
  return findPlanCoverage(findPlan(planId), stageId);
}

export function findSourceCoverage({ subscriptions, apiSpending }, sourceId, stageId) {
  const subscription = subscriptions.find(({ productId }) => productId === sourceId);
  if (subscription) return findSubscriptionCoverage(subscription, stageId);
  const entry = apiSpending.find(({ provider }) => createApiSourceId(provider) === sourceId);
  if (!entry) return 'excluded';
  return API_CHANNELS[entry.channel].stages.includes(stageId) ? 'documented' : 'unconfirmed';
}

export function findAssignment(stack, stageId) {
  const chosen = stack.assignments[stageId];
  if (chosen === 'none') return { sourceId: null, coverage: 'excluded', isChosen: true };
  const sourceIds = listSourceIds(stack, stageId);
  if (chosen && sourceIds.includes(chosen)) return { sourceId: chosen, coverage: findSourceCoverage(stack, chosen, stageId), isChosen: true };
  const sourceId = sourceIds.find((candidate) => findSourceCoverage(stack, candidate, stageId) === 'documented') ?? null;
  return { sourceId, coverage: sourceId ? 'documented' : 'excluded', isChosen: false };
}

function listSourceIds({ subscriptions, apiSpending }, stageId) {
  const planIds = [...subscriptions]
    .sort((first, second) => FREQUENCY_ORDER[first.frequency] - FREQUENCY_ORDER[second.frequency])
    .map(({ productId }) => productId);
  const apiIds = apiSpending.map(({ provider }) => createApiSourceId(provider));
  return stageId === 'automation' ? [...apiIds, ...planIds] : [...planIds, ...apiIds];
}

export function findPrices(model, { inputTokens = 0, outputTokens = 0, customPrices = {}, date }) {
  const { prices } = quote(model, { input: inputTokens, output: outputTokens, runs: 1, cache: 0, offPeak: false, date });
  const custom = customPrices[model.id] ?? {};
  const policy = findCachePolicy(model, date);
  const input = custom.input ?? prices.input;
  const multiplyInput = (multiplier) => (input === null || multiplier === null ? null : input * multiplier);
  return {
    input,
    output: custom.output ?? prices.output,
    cached: custom.cached ?? prices.cached ?? multiplyInput(policy.readMultiplier),
    write: custom.write ?? multiplyInput(policy.writeMultiplier),
  };
}

const listMissing = (prices, names) => names.filter((name) => prices[name] === null);

function findPriceProblem(prices, cacheNames) {
  const missingBase = listMissing(prices, ['input', 'output']);
  if (missingBase.length > 0) return { kind: 'price', missing: missingBase };
  const missingCache = listMissing(prices, cacheNames);
  return missingCache.length > 0 ? { kind: 'cachePrice', missing: missingCache } : null;
}

export function calculateTokenCost({ modelId, inputTokens, cachedTokens, writtenTokens = 0, outputTokens, reasoningTokens = 0, requests, date, customPrices }) {
  const model = findModel(modelId);
  const allOutputTokens = outputTokens + reasoningTokens;
  const freshTokens = inputTokens - cachedTokens - writtenTokens;
  const prices = findPrices(model, { inputTokens, outputTokens: allOutputTokens, customPrices, date });
  const neededCachePrices = [cachedTokens > 0 ? 'cached' : null, writtenTokens > 0 ? 'write' : null].filter(Boolean);
  const problem = findContextProblem(model, inputTokens, allOutputTokens)
    ?? (freshTokens < 0 ? { kind: 'cachedTokens' } : null)
    ?? findPriceProblem(prices, neededCachePrices);
  if (problem) return { prices, perRequest: null, total: null, parts: null, problem };
  const calculatePart = (tokens, price) => (tokens > 0 ? (tokens * price) / TOKENS_PER_MILLION : 0);
  const parts = {
    input: calculatePart(freshTokens, prices.input),
    cached: calculatePart(cachedTokens, prices.cached),
    written: calculatePart(writtenTokens, prices.write),
    output: calculatePart(outputTokens, prices.output),
    reasoning: calculatePart(reasoningTokens, prices.output),
  };
  const perRequest = Object.values(parts).reduce((sum, part) => sum + part, 0);
  return { prices, perRequest, total: perRequest * requests, parts, problem: null };
}

const canRunWithoutCache = (problem) => problem?.kind === 'cachePrice' || problem?.kind === 'cachedTokens';

export function estimateTokenCost(token, date, customPrices) {
  const withoutCache = { ...token, cachedTokens: 0, writtenTokens: 0 };
  const usesCache = (token.cachedTokens > 0 || token.writtenTokens > 0) && isCachingSupported(findModel(token.modelId), date);
  const requested = calculateTokenCost({ ...(usesCache ? token : withoutCache), date, customPrices });
  if (!canRunWithoutCache(requested.problem)) return { result: requested, usesCache: usesCache && !requested.problem, problem: requested.problem };
  return { result: calculateTokenCost({ ...withoutCache, date, customPrices }), usesCache: false, problem: requested.problem };
}

function findContextProblem(model, contextTokens, outputTokens) {
  const createProblem = (message) => ({ kind: 'context', message });
  if (model.maxInput && contextTokens > model.maxInput) return createProblem(`The input is above the ${model.maxInput.toLocaleString('en-US')} token limit of ${model.name}.`);
  if (model.maxOutput && outputTokens > model.maxOutput) return createProblem(`The output is above the ${model.maxOutput.toLocaleString('en-US')} token limit of ${model.name}.`);
  if (model.context && contextTokens + outputTokens > model.context) {
    return createProblem(`The conversation outgrows the ${model.context.toLocaleString('en-US')} token context of ${model.name}.`);
  }
  return null;
}

const addRetries = (calls, retryPercent) => Math.ceil(calls * (1 + retryPercent / PERCENT));

const countCallsBeforeTrim = ({ startTokens, growthTokens, trimAtTokens = 0 }) => (trimAtTokens > 0 && growthTokens > 0
  ? Math.max(1, Math.floor((trimAtTokens - startTokens) / growthTokens) + 1)
  : Infinity);

export function calculateSession({ modelId, startTokens, growthTokens, outputTokens, calls, cacheMissEvery, isCached, retryPercent = 0, trimAtTokens = 0, date, customPrices }) {
  const model = findModel(modelId);
  const callCount = addRetries(calls, retryPercent);
  const callsBeforeTrim = countCallsBeforeTrim({ startTokens, growthTokens, trimAtTokens });
  const unavailable = (problem, tokens = null) => ({ cost: null, callCosts: [], tokens, parts: null, problem });
  const contextProblem = findContextProblem(model, startTokens + (Math.min(callCount, callsBeforeTrim) - 1) * growthTokens, outputTokens);
  if (contextProblem) return unavailable(contextProblem);

  const tokens = { read: 0, written: 0, fresh: 0, output: 0 };
  const parts = { read: 0, written: 0, fresh: 0, output: 0 };
  const callCosts = [];
  let problem = null;
  let cumulativeCost = 0;
  let previousContext = 0;
  for (let call = 1; call <= callCount; call++) {
    const callsSinceTrim = (call - 1) % callsBeforeTrim;
    const context = startTokens + callsSinceTrim * growthTokens;
    const prices = findPrices(model, { inputTokens: context, outputTokens, customPrices, date });
    const isCold = callsSinceTrim === 0 || (cacheMissEvery > 0 && (call - 1) % cacheMissEvery === 0);
    const read = isCached && !isCold ? previousContext : 0;
    const remaining = context - read;
    problem ??= findPriceProblem(prices, isCached ? ['cached', 'write'] : []);
    const callParts = {
      read: read > 0 ? (read * prices.cached) / TOKENS_PER_MILLION : 0,
      written: isCached ? (remaining * prices.write) / TOKENS_PER_MILLION : 0,
      fresh: isCached ? 0 : (remaining * prices.input) / TOKENS_PER_MILLION,
      output: (outputTokens * prices.output) / TOKENS_PER_MILLION,
    };
    const cost = callParts.read + callParts.written + callParts.fresh + callParts.output;
    cumulativeCost += cost;
    for (const part of Object.keys(parts)) parts[part] += callParts[part];
    tokens.read += read;
    tokens[isCached ? 'written' : 'fresh'] += remaining;
    tokens.output += outputTokens;
    callCosts.push({ call, context, cost, cumulativeCost, parts: callParts });
    previousContext = context;
  }
  return problem ? unavailable(problem, tokens) : { cost: cumulativeCost, callCosts, tokens, parts, problem: null };
}

export function countFittingCalls(model, { startTokens, growthTokens, outputTokens }) {
  if (findContextProblem(model, startTokens, outputTokens)) return 0;
  const largestContext = Math.min(model.maxInput ?? Infinity, (model.context ?? Infinity) - outputTokens);
  return growthTokens === 0 ? Infinity : Math.floor((largestContext - startTokens) / growthTokens) + 1;
}

const nameProblem = (problem, kinds, modelId) => (kinds.includes(problem?.kind) ? { ...problem, modelId } : null);

function estimateSession(session, date, customPrices) {
  const model = findModel(session.modelId);
  const wantsCache = session.isCached && isCachingSupported(model, date);
  const calculate = (values, isCached) => calculateSession({ ...values, isCached, date, customPrices });
  const requested = calculate(session, wantsCache);
  const contextProblem = nameProblem(requested.problem, ['context'], model.id);
  const callLimit = contextProblem ? countFittingCalls(model, session) : null;
  const countedSession = callLimit ? { ...session, calls: Math.min(addRetries(session.calls, session.retryPercent), callLimit), retryPercent: 0 } : session;
  const counted = callLimit ? calculate(countedSession, wantsCache) : requested;
  const withoutCache = wantsCache && callLimit !== 0 ? calculate(countedSession, false) : counted;
  const cacheProblem = nameProblem(counted.problem, ['cachePrice'], model.id);
  return { run: cacheProblem ? withoutCache : counted, withoutCache, usesCache: wantsCache && counted.cost !== null, cacheProblem, contextProblem, callLimit };
}

export function estimateAgentRun(session, date, customPrices) {
  const main = estimateSession(session, date, customPrices);
  const subagent = session.subagents > 0
    ? estimateSession({ ...session, modelId: session.subagentModelId ?? session.modelId, calls: session.subagentCalls }, date, customPrices)
    : null;
  const addSubagents = (mainRun, subagentRun) => {
    const subagentCost = subagentRun ? (subagentRun.cost === null ? null : subagentRun.cost * session.subagents) : 0;
    return { main: mainRun, subagentCost, cost: mainRun.cost === null ? null : mainRun.cost + (subagentCost ?? 0), problem: nameProblem(mainRun.problem, ['price', 'context', 'cachePrice'], session.modelId) };
  };
  return {
    run: addSubagents(main.run, subagent?.run),
    withoutCache: addSubagents(main.withoutCache, subagent?.withoutCache),
    usesCache: main.usesCache || subagent?.usesCache === true,
    cacheProblem: main.cacheProblem ?? subagent?.cacheProblem ?? null,
    contextProblem: main.contextProblem ?? subagent?.contextProblem ?? null,
    callLimit: main.contextProblem ? main.callLimit : subagent?.callLimit ?? null,
    subagentProblem: nameProblem(subagent?.run.problem, ['price', 'context'], session.subagentModelId ?? session.modelId),
  };
}

export function calculatePlanOffer(plan, { isAnnual, discountPercent, extraCharges, usesCredit }, apiSpending) {
  const listPrice = isAnnual && plan.annualPrice !== null ? plan.annualPrice / MONTHS_PER_YEAR : plan.monthlyPrice;
  const price = listPrice * (1 - discountPercent / PERCENT);
  const credit = usesCredit ? calculateCreditSaving({ planId: plan.id }, apiSpending) : 0;
  return { price, extraCharges, credit, total: price + extraCharges - credit };
}

export function calculateBreakEvenSessions(monthlyPrice, costPerSession) {
  return costPerSession > 0 ? Math.max(0, Math.ceil(monthlyPrice / costPerSession)) : null;
}

export function calculateAllowanceCost(planPrice, allowance, usageAmount) {
  const fullAllowance = allowance.guaranteedAmount + allowance.variableAmount;
  return {
    lowest: planPrice + Math.max(0, usageAmount - fullAllowance),
    highest: planPrice + Math.max(0, usageAmount - allowance.guaranteedAmount),
  };
}

export function projectMonths(stack, monthlyGrowthPercent, monthCount = MONTHS_PER_YEAR) {
  return Array.from({ length: monthCount }, (_, index) => {
    const factor = (1 + monthlyGrowthPercent / PERCENT) ** index;
    const apiSpending = stack.apiSpending.map((entry) => ({ ...entry, amount: entry.amount === null ? null : entry.amount * factor }));
    return { month: index + 1, monthly: calculateStack({ ...stack, apiSpending }).monthly };
  });
}

export function applyScenario(stack, scenario) {
  const keptSubscriptions = stack.subscriptions
    .filter(({ productId }) => scenario.planChanges[productId] !== 'removed')
    .map((subscription) => {
      const planId = scenario.planChanges[subscription.productId];
      return planId ? changePlan(subscription, planId) : subscription;
    });
  const addedSubscriptions = Object.entries(scenario.addedPlans).map(([productId, planId]) => createSubscription(productId, planId));
  const apiSpending = stack.apiSpending.map((entry) => ({ ...entry, amount: entry.amount === null ? null : entry.amount * scenario.apiMultiplier }));
  return { ...stack, subscriptions: [...keptSubscriptions, ...addedSubscriptions], apiSpending, priceMultiplier: 1 + scenario.priceChangePercent / PERCENT };
}

export const createSubscription = (productId, planId, details = {}) => ({
  productId, planId, priceOverride: null, billing: 'monthly', frequency: 'unsure', payer: 'me', creditClaimed: false, customStages: [], ...details,
});

export function changePlan(subscription, planId) {
  const hadCredit = findPlan(subscription.planId).includedApiCredit !== null;
  const hasCredit = findPlan(planId).includedApiCredit !== null;
  const hasAnnual = findPlan(planId).annualPrice !== null;
  return {
    ...subscription, planId, priceOverride: null, billing: hasAnnual ? subscription.billing : 'monthly',
    creditClaimed: subscription.creditClaimed && hadCredit && hasCredit,
  };
}
