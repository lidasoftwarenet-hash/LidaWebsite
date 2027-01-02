import { verified as MODEL_PRICES_VERIFIED } from '../ai-selector/data.js';
import { calculatePlanPrice, calculateStack, estimateAgentRun } from './cost-engine.js';
import { findBenefits } from './findings.js';
import { CATALOG_VERIFIED, findPlan } from './plans.js';

export const MAXIMUM_SNAPSHOTS = 24;
const MONTH_LENGTH = 7;
const UNCHANGED_LIMIT = 0.005;
const LOW_USAGE = ['rarely'];

const calculateApiNet = (state, total) => total.monthly - calculateStack({ ...state, apiSpending: [] }).monthly;

export function createSnapshot(state, date) {
  const total = calculateStack(state);
  const session = estimateAgentRun(state.session, date, state.customPrices);
  const isSessionComplete = session.run.cost !== null && !session.contextProblem && !session.subagentProblem;
  return {
    month: date.slice(0, MONTH_LENGTH), takenOn: date, planPricesVerified: CATALOG_VERIFIED, modelPricesVerified: MODEL_PRICES_VERIFIED,
    monthly: total.monthly, apiMonthly: calculateApiNet(state, total), isLowerBound: total.isLowerBound, budget: state.budget,
    sessionMonthly: isSessionComplete ? session.run.cost * state.session.sessionsPerMonth : null,
    tools: state.subscriptions.map((subscription) => ({
      productId: subscription.productId, planId: subscription.planId, frequency: subscription.frequency, payer: subscription.payer,
      amount: calculatePlanPrice(subscription).amount, listPrice: findPlan(subscription.planId).monthlyPrice,
    })),
    benefitIds: findBenefits(state).map(({ id }) => id),
  };
}

export function addSnapshot(snapshots, snapshot) {
  return [...snapshots.filter(({ month }) => month !== snapshot.month), snapshot].sort((first, second) => first.month.localeCompare(second.month)).slice(-MAXIMUM_SNAPSHOTS);
}

export function compareSnapshots(previous, current) {
  const findTool = (snapshot, wantedId) => snapshot.tools.find(({ productId }) => productId === wantedId);
  const kept = current.tools.filter(({ productId }) => findTool(previous, productId)).map((tool) => ({ tool, before: findTool(previous, tool.productId) }));
  const hasSamePlan = ({ tool, before }) => tool.planId === before.planId;
  return {
    difference: current.monthly - previous.monthly, apiDifference: current.apiMonthly - previous.apiMonthly,
    isComparable: !previous.isLowerBound && !current.isLowerBound,
    added: current.tools.filter(({ productId }) => !findTool(previous, productId)),
    removed: previous.tools.filter(({ productId }) => !findTool(current, productId)),
    planChanges: kept.filter((pair) => !hasSamePlan(pair)),
    usageChanges: kept.filter(({ tool, before }) => tool.frequency !== before.frequency),
    priceChanges: kept.filter((pair) => hasSamePlan(pair) && pair.tool.listPrice !== null && pair.before.listPrice !== null && Math.abs(pair.tool.listPrice - pair.before.listPrice) > UNCHANGED_LIMIT),
    underused: kept.filter(({ tool, before }) => tool.amount > 0 && tool.payer === 'me' && LOW_USAGE.includes(tool.frequency) && LOW_USAGE.includes(before.frequency)),
    newBenefitIds: current.benefitIds.filter((benefitId) => !previous.benefitIds.includes(benefitId)),
  };
}
