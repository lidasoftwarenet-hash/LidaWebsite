import { calculatePlanPrice, calculateStack, changePlan, estimateAgentRun, findAssignment, findSourceCoverage, listNeededStages, MONTHS_PER_YEAR } from './cost-engine.js';
import { formatMoney } from './format.js';
import { findSourceName } from './marks.js';
import { findNextPlan, findPlan, findProduct } from './plans.js';

const PERCENT = 100;

export const EVENTS = {
  limit: { label: 'It reached its usage limit', headline: 'reached its limit', isStillPaid: true },
  outage: { label: 'It is temporarily unavailable', headline: 'is unavailable', isStillPaid: true },
  cancelled: { label: 'You cancelled the subscription', headline: 'is cancelled', isStillPaid: false },
};

export const LIMIT_FREQUENCIES = {
  unsure: { label: 'Not sure', blockedPercent: null, description: 'an unknown share of your work' },
  sometimes: { label: 'Sometimes', blockedPercent: 5, description: 'about 1 working day in 20' },
  mostWeeks: { label: 'Most weeks', blockedPercent: 20, description: 'about 1 working day in 5' },
  mostDays: { label: 'Most days', blockedPercent: 40, description: 'about 2 working days in 5' },
};

const RESPONSES_BY_EVENT = {
  limit: ['wait', 'switch', 'pay', 'upgrade'],
  outage: ['wait', 'switch'],
  cancelled: ['wait', 'switch', 'pay'],
};

export function listFallbacks(stack, pulledProductId) {
  return stack.subscriptions.filter(({ productId }) => productId !== pulledProductId);
}

export function listResponses(stack, pull) {
  const subscription = stack.subscriptions.find(({ productId }) => productId === pull.productId);
  const product = findProduct(pull.productId);
  return RESPONSES_BY_EVENT[pull.event].filter((response) => {
    if (response === 'switch') return listFallbacks(stack, pull.productId).length > 0;
    if (response === 'upgrade') return findNextPlan(subscription.planId) !== null;
    if (response === 'pay') return pull.event === 'limit' ? product.extraUsageLabel !== null : product.apiKeyStages.length > 0;
    return true;
  });
}

export function estimateBlockedWork(session, limitFrequency, date, customPrices) {
  const { blockedPercent } = LIMIT_FREQUENCIES[limitFrequency];
  const { run, cacheProblem, contextProblem } = estimateAgentRun(session, date, customPrices);
  const isCacheLeftOut = cacheProblem !== null;
  if (run.cost === null || contextProblem) return { amount: null, missing: contextProblem ? 'context' : 'price', isCacheLeftOut };
  if (blockedPercent === null) return { amount: null, missing: 'frequency', isCacheLeftOut };
  return { amount: (session.sessionsPerMonth * blockedPercent * run.cost) / PERCENT, missing: null, isCacheLeftOut };
}

export function simulatePull(stack, pull, date) {
  const product = findProduct(pull.productId);
  const subscription = stack.subscriptions.find(({ productId }) => productId === pull.productId);
  const plan = findPlan(subscription.planId);
  const nextPlan = findNextPlan(subscription.planId);
  const stages = listNeededStages(stack).map(({ id }) => simulateStage({ stack, pull, product, plan, nextPlan, stageId: id }));
  const before = calculateStack(stack);
  const baseAfter = calculateStack(createChangedStack(stack, pull, nextPlan));
  const extraCost = pull.response === 'pay' ? findExtraCost(stack, pull, date) : { amount: 0, kind: 'none' };
  const isCancelledPriceMissing = pull.event === 'cancelled' && subscription.payer === 'me' && calculatePlanPrice(subscription).amount === null;
  const monthlyAfter = baseAfter.monthly + (extraCost.amount ?? 0);
  return {
    product, plan, nextPlan, stages, extraCost,
    before: { monthly: before.monthly, annual: before.monthly * MONTHS_PER_YEAR, isLowerBound: before.isLowerBound },
    after: { monthly: monthlyAfter, annual: monthlyAfter * MONTHS_PER_YEAR, isLowerBound: baseAfter.isLowerBound || extraCost.amount === null },
    difference: monthlyAfter - before.monthly,
    isDifferenceKnown: extraCost.amount !== null && !isCancelledPriceMissing,
    notes: listNotes({ stack, pull, product, plan, nextPlan, before, after: baseAfter, extraCost }),
  };
}

export function describeStages(stack) {
  return listNeededStages(stack).map(({ id }) => {
    const { sourceId, coverage } = findAssignment(stack, id);
    const status = sourceId === null ? 'idle' : coverage === 'documented' ? 'active' : 'uncertain';
    return { stageId: id, status, sourceId, previousSourceId: sourceId, isEssential: stack.essentials.includes(id) };
  });
}

function createChangedStack(stack, pull, nextPlan) {
  if (pull.event === 'cancelled') {
    return { ...stack, subscriptions: stack.subscriptions.filter(({ productId }) => productId !== pull.productId) };
  }
  if (pull.response !== 'upgrade') return stack;
  return { ...stack, subscriptions: stack.subscriptions.map((subscription) =>
    subscription.productId === pull.productId ? changePlan(subscription, nextPlan.id) : subscription) };
}

function findExtraCost(stack, pull, date) {
  if (!pull.usesLabEstimate || pull.event !== 'limit') return { amount: pull.extraCost, kind: pull.extraCost === null ? 'unknown' : 'entered' };
  const estimate = estimateBlockedWork(stack.session, pull.limitFrequency, date, stack.customPrices);
  return { ...estimate, kind: estimate.amount === null ? 'unknown' : 'estimated' };
}

function simulateStage({ stack, pull, product, plan, nextPlan, stageId }) {
  const { sourceId, coverage } = findAssignment(stack, stageId);
  const isEssential = stack.essentials.includes(stageId);
  const describe = (status, currentSourceId, note) => ({ stageId, status, previousSourceId: sourceId, sourceId: currentSourceId, note, isEssential });
  if (sourceId === null) return describe('idle', null, 'No tool was connected');
  if (sourceId !== pull.productId) return describe(coverage === 'documented' ? 'active' : 'uncertain', sourceId, 'Not affected');
  if (pull.event === 'limit' && plan.unaffectedByLimit.includes(stageId)) {
    return describe('active', sourceId, 'Keeps working. Documented as unlimited');
  }
  if (pull.response === 'switch') return simulateSwitch({ stack, pull, stageId, describe });
  if (pull.response === 'upgrade') return describe('upgraded', sourceId, `${nextPlan.name}: ${nextPlan.allowance.statement}`);
  if (pull.response === 'pay' && pull.event === 'limit') return describe('paid', sourceId, `Continues with ${product.extraUsageLabel}`);
  if (pull.response === 'pay' && product.apiKeyStages.includes(stageId)) return describe('paid', sourceId, `Continues with a ${product.apiProvider} API key`);
  return describe(...findStoppedState(pull.event));
}

function simulateSwitch({ stack, pull, stageId, describe }) {
  const backupId = stack.backups[stageId];
  const fallbackId = backupId && backupId !== pull.productId ? backupId : pull.fallbackProductId;
  const fallbackCoverage = findSourceCoverage(stack, fallbackId, stageId);
  const fallbackName = findSourceName(fallbackId);
  if (fallbackCoverage === 'documented') return describe('moved', fallbackId, fallbackId === backupId ? 'Your chosen backup. Capacity unknown' : 'Documented. Capacity unknown');
  if (fallbackCoverage === 'unconfirmed') return describe('uncertain', fallbackId, `Not confirmed for ${fallbackName}`);
  return describe(...findStoppedState(pull.event, `${fallbackName} does not include this`));
}

function findStoppedState(event, reason) {
  if (event === 'cancelled') return ['uncovered', null, reason ?? 'No other tool is connected to this yet'];
  const waiting = event === 'limit' ? 'Waits for the reset' : 'Waits until it is back';
  return ['paused', null, reason ? `${reason}. ${waiting}` : waiting];
}

function listNotes({ stack, pull, product, plan, nextPlan, before, after, extraCost }) {
  const notes = [];
  const add = (kind, text) => notes.push({ kind, text });
  const credit = plan.includedApiCredit;
  const planPrice = before.lines.find(({ id }) => id === product.id).amount;
  const subscription = stack.subscriptions.find(({ productId }) => productId === pull.productId);

  if (EVENTS[pull.event].isStillPaid) add('fact', `You still pay for ${product.name}. Stopping does not pause the bill.`);
  if (pull.event === 'limit') {
    const { blockedPercent, description } = LIMIT_FREQUENCIES[pull.limitFrequency];
    add('unknown', plan.allowance.kind === 'unpublished'
      ? `${product.name} does not publish a fixed limit, so nobody can predict the date.`
      : `Your plan includes ${plan.allowance.statement}. When it runs out depends on your usage.`);
    if (blockedPercent !== null) add('assumption', `Your answer affects ${description}. This is a starting assumption of ${blockedPercent}%, not a measurement.`);
  }
  if (pull.event === 'cancelled' && credit && subscription.creditClaimed && planPrice !== null) {
    const actualSaving = before.monthly - after.monthly;
    if (subscription.payer === 'me' && actualSaving < planPrice) {
      add('fact', `The included API credit ends too. You save ${formatMoney(actualSaving)} a month, not ${formatMoney(planPrice)}.`);
    }
  }
  if (pull.event === 'cancelled') add('fact', 'Access can continue until the end of a period you already paid for.');
  if (pull.response === 'switch') add('unknown', 'Results and capacity can differ between tools. Documented support does not mean equal quality.');
  if (pull.response === 'pay' && extraCost.amount === null) add('unknown', 'The cost of extra usage is missing, so the total is a minimum.');
  if (pull.response === 'pay' && extraCost.kind === 'estimated') add('assumption', 'Extra usage comes from your Agent Lab session. It assumes those sessions match your blocked work.');
  if (extraCost.kind === 'estimated' && extraCost.isCacheLeftOut) add('unknown', 'The cache price of your Agent Lab model is missing, so the estimate leaves caching out.');
  if (pull.response === 'pay' && pull.event === 'limit' && credit) add('fact', 'Included API credits do not pay for extra plan usage.');
  if (pull.response === 'upgrade') {
    add('unknown', `${nextPlan.name} has a higher allowance, but it may still run out.`);
    if (nextPlan.includedApiCredit && !credit) add('fact', `${nextPlan.name} also includes $${nextPlan.includedApiCredit.amount} of API credits a month, once claimed.`);
  }
  return notes;
}
