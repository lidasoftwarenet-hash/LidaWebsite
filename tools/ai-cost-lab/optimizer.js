import { calculatePlanPrice, calculateStack, changePlan, createSubscription, findAssignment, findSourceCoverage, findSubscriptionCoverage, listNeededStages } from './cost-engine.js';
import { API_PROVIDERS, CATALOG_VERIFIED, findPlan, findPriceAge, findProduct, isCustomProduct, PRODUCTS, STAGES } from './plans.js';

const MAXIMUM_NEW_TOOLS = 2;
const BACKUP_COUNT = 2;
const UNCHANGED_LIMIT = 0.005;
const API_PREFIX = 'api:';

export const STRATEGIES = {
  economy: { name: 'Economy', purpose: 'The lowest bill that still covers the work you need' },
  balanced: { name: 'Balanced', purpose: 'The lowest bill that also gives your essential work a backup' },
  resilient: { name: 'Resilient', purpose: 'The most work with a backup, within your budget' },
};

function listCoveredStageIds(stack, subscription) {
  const isCurrent = stack.subscriptions.some(({ productId, planId }) => productId === subscription.productId && planId === subscription.planId);
  return STAGES.map(({ id }) => id).filter((stageId) => findSubscriptionCoverage(subscription, stageId) === 'documented'
    || (isCurrent && findAssignment(stack, stageId).sourceId === subscription.productId));
}

const createOption = (stack, subscription, kind) => ({
  kind, subscription, productId: subscription.productId, providerId: subscription.productId, stageIds: listCoveredStageIds(stack, subscription),
  cost: calculateOptionCost(stack, subscription),
});

function calculateOptionCost(stack, subscription) {
  if (subscription.payer !== 'me') return 0;
  const withTool = calculateStack({ ...stack, subscriptions: [subscription] }).monthly;
  return withTool - calculateStack({ ...stack, subscriptions: [] }).monthly;
}

function listCheapestPlans(product, { allowsFreePlans }, date) {
  if (findPriceAge(CATALOG_VERIFIED, date) === 'stale') return [];
  const pricedPlans = product.plans.filter(({ monthlyPrice }) => monthlyPrice !== null && (monthlyPrice > 0 || allowsFreePlans));
  return pricedPlans.filter((plan) => plan.documentedStages.length > 0 && !pricedPlans.some((other) => other.monthlyPrice < plan.monthlyPrice
    && plan.documentedStages.every((stageId) => other.documentedStages.includes(stageId))));
}

export function findFixedReason(stack, subscription) {
  if (subscription.payer !== 'me') return 'employer';
  if (stack.lockedTools.includes(subscription.productId)) return 'locked';
  return calculatePlanPrice(subscription).amount === null ? 'price' : null;
}

function listOwnedOptions(stack, subscription, rules, date) {
  const current = createOption(stack, subscription, 'kept');
  if (findFixedReason(stack, subscription)) return [current];
  const removed = { kind: 'removed', productId: subscription.productId, stageIds: [], cost: 0 };
  if (isCustomProduct(subscription.productId)) return [current, removed];
  const currentPrice = findPlan(subscription.planId).monthlyPrice;
  const isProtected = rules.keepsDailyPlans && subscription.frequency === 'daily';
  const changed = listCheapestPlans(findProduct(subscription.productId), rules, date)
    .filter(({ id, monthlyPrice }) => id !== subscription.planId && !(isProtected && monthlyPrice < currentPrice))
    .map(({ id }) => createOption(stack, changePlan(subscription, id), 'changed'));
  return isProtected ? [current, ...changed] : [current, removed, ...changed];
}

function listNewOptions(stack, rules, date) {
  if (!rules.allowsNewTools) return [];
  const ownedIds = new Set(stack.subscriptions.map(({ productId }) => productId));
  return PRODUCTS.filter(({ id }) => !ownedIds.has(id))
    .map((product) => listCheapestPlans(product, rules, date).map(({ id }) => createOption(stack, createSubscription(product.id, id), 'added')));
}

const countNewTools = (combination) => combination.filter(({ kind }) => kind === 'added').length;

function listCombinations(ownedChoices, newChoices, measure) {
  let measuredOnes = [measure([])];
  const extend = (choices, candidates) => candidates.flatMap(({ combination }) => choices.map((choice) => measure([...combination, choice])));
  for (const choices of ownedChoices) measuredOnes = keepCheapest(extend(choices, measuredOnes));
  for (const choices of newChoices) {
    const extendable = measuredOnes.filter(({ combination }) => countNewTools(combination) < MAXIMUM_NEW_TOOLS);
    measuredOnes = keepCheapest([...measuredOnes, ...extend(choices, extendable)]);
  }
  return measuredOnes;
}

function keepCheapest(measuredOnes) {
  const cheapest = new Map();
  for (const measured of measuredOnes) {
    const coverage = [countNewTools(measured.combination), measured.missingIds, measured.backedUpIds].join('|');
    const best = cheapest.get(coverage);
    if (best && compareCost(measured, best) >= 0) continue;
    cheapest.delete(coverage);
    cheapest.set(coverage, measured);
  }
  return [...cheapest.values()];
}

function listApiCoverage(stack) {
  return stack.apiSpending.map(({ provider }) => ({
    providerId: API_PROVIDERS.find(({ name }) => name === provider).productId, stageIds: STAGES.map(({ id }) => id).filter((stageId) => findSourceCoverage(stack, `${API_PREFIX}${provider}`, stageId) === 'documented'),
  }));
}

function countProviders(sources, stageId) {
  return new Set(sources.filter(({ stageIds }) => stageIds.includes(stageId)).map(({ providerId }) => providerId)).size;
}

function measureCombination(combination, apiCoverage, neededIds) {
  const sources = [...combination.filter(({ kind }) => kind !== 'removed'), ...apiCoverage];
  const providerCounts = new Map(neededIds.map((stageId) => [stageId, countProviders(sources, stageId)]));
  return {
    combination,
    cost: combination.reduce((sum, { cost }) => sum + cost, 0),
    changeCount: combination.filter(({ kind }) => kind !== 'kept').length,
    missingIds: neededIds.filter((stageId) => providerCounts.get(stageId) === 0),
    backedUpIds: neededIds.filter((stageId) => providerCounts.get(stageId) >= BACKUP_COUNT),
  };
}

const compareCost = (first, second) => (Math.abs(first.cost - second.cost) < UNCHANGED_LIMIT ? first.changeCount - second.changeCount : first.cost - second.cost);
const findBest = (candidates, compare) => candidates.reduce((best, candidate) => (best && compare(best, candidate) <= 0 ? best : candidate), null);

export function optimizeStack(stack, date) {
  const rules = stack.optimizer;
  const neededIds = listNeededStages(stack).map(({ id }) => id);
  const essentialIds = stack.essentials.filter((stageId) => neededIds.includes(stageId));
  const current = calculateStack(stack);
  if (neededIds.length === 0) return { alternatives: [], blockers: ['work'], current };
  const apiCoverage = listApiCoverage(stack);
  const emptyStack = { ...stack, subscriptions: [] };
  const apiCost = calculateStack(emptyStack).monthly;
  const ownedChoices = stack.subscriptions.map((subscription) => listOwnedOptions(stack, subscription, rules, date));
  const measured = listCombinations(ownedChoices, listNewOptions(stack, rules, date), (combination) => measureCombination(combination, apiCoverage, neededIds));
  const covering = measured.filter(({ missingIds }) => missingIds.length === 0);
  const protectedOnes = covering.filter(({ backedUpIds }) => !rules.needsBackup || essentialIds.every((stageId) => backedUpIds.includes(stageId)));
  const canCheckBudget = stack.budget !== null;
  const affordable = protectedOnes.filter(({ cost }) => !canCheckBudget || cost + apiCost <= stack.budget + UNCHANGED_LIMIT);
  if (affordable.length === 0) return { alternatives: [], blockers: [findBlocker({ covering, protectedOnes })], current, cheapest: findBest(protectedOnes, compareCost), apiCost };

  const withEssentialBackup = affordable.filter(({ backedUpIds }) => essentialIds.length > 0 && essentialIds.every((stageId) => backedUpIds.includes(stageId)));
  const chosen = {
    economy: findBest(affordable, compareCost),
    balanced: findBest(withEssentialBackup, compareCost),
    resilient: findBest(affordable, (first, second) => second.backedUpIds.length - first.backedUpIds.length || compareCost(first, second)),
  };
  return { alternatives: describeAlternatives(stack, chosen, current, neededIds), blockers: [], current, hasBalanced: chosen.balanced !== null, needsEssential: essentialIds.length === 0 };
}

function findBlocker({ covering, protectedOnes }) {
  if (covering.length === 0) return 'coverage';
  return protectedOnes.length === 0 ? 'backup' : 'budget';
}

function describeAlternatives(stack, chosen, current, neededIds) {
  const alternatives = [];
  for (const [strategyId, measured] of Object.entries(chosen)) {
    if (!measured) continue;
    const matching = alternatives.find(({ combination }) => combination === measured.combination);
    if (matching) matching.strategyIds.push(strategyId);
    else alternatives.push({ strategyIds: [strategyId], ...describeAlternative(stack, measured, current, neededIds) });
  }
  return alternatives;
}

function describeAlternative(stack, { combination, backedUpIds }, current, neededIds) {
  const subscriptions = combination.filter(({ kind }) => kind !== 'removed').map(({ subscription }) => subscription);
  const costs = calculateStack({ ...stack, subscriptions });
  const listStages = (list) => STAGES.map(({ id }) => id).filter((stageId) => list.some((subscription) => findSubscriptionCoverage(subscription, stageId) === 'documented'));
  const before = listStages(stack.subscriptions);
  const after = listStages(subscriptions);
  const changes = combination.filter(({ kind }) => kind !== 'kept').map(({ kind, productId, subscription }) => ({
    kind, productId, planId: subscription?.planId ?? null, previous: stack.subscriptions.find((owned) => owned.productId === productId) ?? null,
  }));
  return {
    combination, changes, costs, saving: current.monthly - costs.monthly,
    lostStageIds: before.filter((stageId) => !after.includes(stageId)),
    gainedStageIds: after.filter((stageId) => !before.includes(stageId)),
    backedUpIds, singleStageIds: neededIds.filter((stageId) => !backedUpIds.includes(stageId)),
    planChanges: Object.fromEntries(changes.filter(({ kind }) => kind !== 'added').map(({ kind, productId, planId }) => [productId, kind === 'removed' ? 'removed' : planId])),
    addedPlans: Object.fromEntries(changes.filter(({ kind }) => kind === 'added').map(({ productId, planId }) => [productId, planId])),
  };
}
