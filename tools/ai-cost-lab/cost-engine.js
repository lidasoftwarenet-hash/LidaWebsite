import { models } from '../ai-selector/data.js';
import { active, quote } from '../ai-selector/engine.js';
import { findCachePolicy, isCachingSupported } from './cache-rules.js';
import { API_CHANNELS, CATALOG_VERIFIED, findPlan, findPlanCoverage, findProduct, STAGES } from './plans.js';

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
      id: product.id, label: `${product.name} ${findPlan(subscription.planId).name}`, amount, kind, payer: subscription.payer,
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
    lines, unknownCount, monthly: sumKnown(personalLines), isLowerBound: unknownCount > 0,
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

export function findSourceCoverage({ subscriptions, apiSpending }, sourceId, stageId) {
  const subscription = subscriptions.find(({ productId }) => productId === sourceId);
  if (subscription) return findPlanCoverage(findPlan(subscription.planId), stageId);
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

export function calculateTokenCost({ modelId, inputTokens, cachedTokens, outputTokens, requests, date, customPrices }) {
  const model = findModel(modelId);
  const prices = findPrices(model, { inputTokens, outputTokens, customPrices, date });
  const problem = findContextProblem(model, inputTokens, outputTokens)
    ?? (cachedTokens > inputTokens ? { kind: 'cachedTokens' } : null)
    ?? findPriceProblem(prices, cachedTokens > 0 ? ['cached'] : []);
  if (problem) return { prices, perRequest: null, total: null, parts: null, problem };
  const parts = {
    input: ((inputTokens - cachedTokens) * prices.input) / TOKENS_PER_MILLION,
    cached: cachedTokens > 0 ? (cachedTokens * prices.cached) / TOKENS_PER_MILLION : 0,
    output: (outputTokens * prices.output) / TOKENS_PER_MILLION,
  };
  const perRequest = parts.input + parts.cached + parts.output;
  return { prices, perRequest, total: perRequest * requests, parts, problem: null };
}

const canRunWithoutCache = (problem) => problem?.kind === 'cachePrice' || problem?.kind === 'cachedTokens';

export function estimateTokenCost(token, date, customPrices) {
  const usesCache = token.cachedTokens > 0 && isCachingSupported(findModel(token.modelId), date);
  const requested = calculateTokenCost({ ...token, cachedTokens: usesCache ? token.cachedTokens : 0, date, customPrices });
  if (!canRunWithoutCache(requested.problem)) return { result: requested, usesCache: usesCache && !requested.problem, problem: requested.problem };
  return { result: calculateTokenCost({ ...token, cachedTokens: 0, date, customPrices }), usesCache: false, problem: requested.problem };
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

export function calculateSession({ modelId, startTokens, growthTokens, outputTokens, calls, cacheMissEvery, isCached, retryPercent = 0, date, customPrices }) {
  const model = findModel(modelId);
  const callCount = addRetries(calls, retryPercent);
  const unavailable = (problem, tokens = null) => ({ cost: null, callCosts: [], tokens, parts: null, problem });
  const contextProblem = findContextProblem(model, startTokens + (callCount - 1) * growthTokens, outputTokens);
  if (contextProblem) return unavailable(contextProblem);

  const tokens = { read: 0, written: 0, fresh: 0, output: 0 };
  const parts = { read: 0, written: 0, fresh: 0, output: 0 };
  const callCosts = [];
  let problem = null;
  let cumulativeCost = 0;
  let previousContext = 0;
  for (let call = 1; call <= callCount; call++) {
    const context = startTokens + (call - 1) * growthTokens;
    const prices = findPrices(model, { inputTokens: context, outputTokens, customPrices, date });
    const isCold = call === 1 || (cacheMissEvery > 0 && (call - 1) % cacheMissEvery === 0);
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

export function calculateAgentRun(session, date, customPrices) {
  const main = calculateSession({ ...session, date, customPrices });
  if (main.cost === null || session.subagents === 0) return { main, subagentCost: 0, cost: main.cost, problem: main.problem };
  const subagent = calculateSession({ ...session, calls: session.subagentCalls, date, customPrices });
  if (subagent.cost === null) return { main, subagentCost: null, cost: null, problem: subagent.problem };
  const subagentCost = subagent.cost * session.subagents;
  return { main, subagentCost, cost: main.cost + subagentCost, problem: null };
}

export function countFittingCalls(model, { startTokens, growthTokens, outputTokens }) {
  if (findContextProblem(model, startTokens, outputTokens)) return 0;
  const largestContext = Math.min(model.maxInput ?? Infinity, (model.context ?? Infinity) - outputTokens);
  return growthTokens === 0 ? Infinity : Math.floor((largestContext - startTokens) / growthTokens) + 1;
}

function shortenSession(session, callLimit) {
  const limitCalls = (calls) => Math.min(addRetries(calls, session.retryPercent), callLimit);
  return { ...session, calls: limitCalls(session.calls), subagentCalls: limitCalls(session.subagentCalls), retryPercent: 0 };
}

export function estimateAgentRun(session, date, customPrices) {
  const model = findModel(session.modelId);
  const wantsCache = session.isCached && isCachingSupported(model, date);
  const requested = calculateAgentRun({ ...session, isCached: wantsCache }, date, customPrices);
  const contextProblem = requested.problem?.kind === 'context' ? requested.problem : null;
  const callLimit = contextProblem ? countFittingCalls(model, session) : null;
  if (callLimit === 0) return { run: requested, withoutCache: requested, usesCache: false, cacheProblem: null, contextProblem, callLimit };
  const countedSession = contextProblem ? shortenSession(session, callLimit) : session;
  const counted = contextProblem ? calculateAgentRun({ ...countedSession, isCached: wantsCache }, date, customPrices) : requested;
  const withoutCache = wantsCache ? calculateAgentRun({ ...countedSession, isCached: false }, date, customPrices) : counted;
  const cacheProblem = counted.problem?.kind === 'cachePrice' ? counted.problem : null;
  return { run: cacheProblem ? withoutCache : counted, withoutCache, usesCache: wantsCache && counted.cost !== null, cacheProblem, contextProblem, callLimit };
}

export function calculateBreakEvenSessions(monthlyPrice, costPerSession) {
  return costPerSession > 0 ? Math.ceil(monthlyPrice / costPerSession) : null;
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
  const subscriptions = stack.subscriptions
    .filter(({ productId }) => scenario.planChanges[productId] !== 'removed')
    .map((subscription) => {
      const planId = scenario.planChanges[subscription.productId];
      return planId ? changePlan(subscription, planId) : subscription;
    });
  const apiSpending = stack.apiSpending.map((entry) => ({ ...entry, amount: entry.amount === null ? null : entry.amount * scenario.apiMultiplier }));
  return { ...stack, subscriptions, apiSpending, priceMultiplier: 1 + scenario.priceChangePercent / PERCENT };
}

export function changePlan(subscription, planId) {
  const hadCredit = findPlan(subscription.planId).includedApiCredit !== null;
  const hasCredit = findPlan(planId).includedApiCredit !== null;
  const hasAnnual = findPlan(planId).annualPrice !== null;
  return {
    ...subscription, planId, priceOverride: null, billing: hasAnnual ? subscription.billing : 'monthly',
    creditClaimed: subscription.creditClaimed && hadCredit && hasCredit,
  };
}
