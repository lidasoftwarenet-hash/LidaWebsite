import { applyScenario, calculateStack, canCompareScenario, estimateAgentRun, findModel, MONTHS_PER_YEAR } from './cost-engine.js';
import { formatList, formatNumber } from './format.js';
import { findPlan, findProduct, nameSubscription } from './plans.js';
import { describeStages } from './plug-simulator.js';
import { calculateTeam, resizeTeam } from './team.js';
import { calculateWorkflow, WORKFLOW_STAGES } from './workflow.js';

export const nameScenario = ({ id, name }) => name.trim() || `Scenario ${id}`;

const removeUnchanged = (changes) => Object.fromEntries(Object.entries(changes).filter(([, value]) => value !== null));

function estimateSessions(session, date, customPrices) {
  const { run, contextProblem, subagentProblem } = estimateAgentRun(session, date, customPrices);
  return run.cost === null || contextProblem || subagentProblem ? null : run.cost * session.sessionsPerMonth;
}

function calculateApiSteps(workflow) {
  return workflow.isLowerBound ? null : workflow.apiMonthly;
}

export function estimateScenarioWork(state, scenario, date) {
  const sessionChanges = removeUnchanged(scenario.session);
  const rows = [];
  if (Object.keys(sessionChanges).length > 0) {
    rows.push({ id: 'session', name: 'Agent sessions', today: estimateSessions(state.session, date, state.customPrices), later: estimateSessions({ ...state.session, ...sessionChanges }, date, state.customPrices) });
  }
  if (scenario.workflowModelId) {
    const route = { routeModelId: scenario.workflowModelId, routedStages: WORKFLOW_STAGES.map(({ id }) => id) };
    rows.push({ id: 'workflow', name: 'Workflow steps on an API', today: calculateApiSteps(calculateWorkflow(state, date)), later: calculateApiSteps(calculateWorkflow(state, date, route)) });
  }
  if (scenario.developers !== null && state.team.plans.length > 0) {
    const calculate = (team) => {
      const result = calculateTeam(team);
      return result.isLowerBound ? null : result.monthly;
    };
    rows.push({ id: 'team', name: `Team of ${scenario.developers}`, today: calculate(state.team), later: calculate(resizeTeam(state.team, scenario.developers)) });
  }
  return rows;
}

const listCovered = (stack) => describeStages(stack).filter(({ sourceId }) => sourceId).map(({ stageId }) => stageId);

export function evaluateScenario(state, scenario, date) {
  const stack = applyScenario(state, scenario);
  const costs = calculateStack(stack);
  const today = calculateStack(state);
  const workingStack = { ...stack, subscriptions: stack.subscriptions.filter(({ productId }) => productId !== scenario.unavailableId) };
  const covered = listCovered(state);
  const coveredLater = listCovered(workingStack);
  const keepsCredit = (planId) => planId !== 'removed' && (planId === undefined || findPlan(planId).includedApiCredit !== null);
  return {
    scenario, costs, difference: costs.monthly - today.monthly, annualDifference: (costs.monthly - today.monthly) * MONTHS_PER_YEAR, isComparable: canCompareScenario(state, scenario),
    lostStageIds: covered.filter((stageId) => !coveredLater.includes(stageId)), gainedStageIds: coveredLater.filter((stageId) => !covered.includes(stageId)),
    lostCredits: state.subscriptions.filter(({ productId, planId }) => findPlan(planId).includedApiCredit && !keepsCredit(scenario.planChanges[productId])).map(({ planId }) => findPlan(planId).includedApiCredit),
    work: estimateScenarioWork(state, scenario, date),
  };
}

function describeSessionChanges({ modelId, isCached, calls, sessionsPerMonth }) {
  const changes = [
    modelId ? `use ${findModel(modelId).name}` : null, isCached === null ? null : `run ${isCached ? 'with' : 'without'} caching`,
    calls === null ? null : `take ${formatNumber(calls)} calls`, sessionsPerMonth === null ? null : `happen ${formatNumber(sessionsPerMonth)} times a month`,
  ].filter(Boolean);
  return changes.length > 0 ? [`Agent sessions ${formatList(changes)}.`] : [];
}

export function describeScenario({ subscriptions }, scenario) {
  const { planChanges, addedPlans, apiMultiplier, priceChangePercent, unavailableId, session, workflowModelId, developers } = scenario;
  const describePlanChange = ([productId, planId]) => {
    const previous = subscriptions.find((subscription) => subscription.productId === productId);
    return planId === 'removed' ? `Cancel ${nameSubscription(previous)}.` : `Move ${findProduct(productId).name} from ${findPlan(previous.planId).name} to ${findPlan(planId).name}.`;
  };
  return [
    ...Object.entries(planChanges).map(describePlanChange),
    ...Object.entries(addedPlans).map(([productId, planId]) => `Add ${nameSubscription({ productId, planId })}.`),
    ...(apiMultiplier === 1 ? [] : [`API spending is ${formatNumber(apiMultiplier)} times today.`]),
    ...(priceChangePercent === 0 ? [] : [`Plan prices are ${formatNumber(Math.abs(priceChangePercent))}% ${priceChangePercent > 0 ? 'higher' : 'lower'}.`]),
    ...(unavailableId ? [`${findProduct(unavailableId).name} is unavailable, but still paid for.`] : []),
    ...describeSessionChanges(session),
    ...(workflowModelId ? [`Workflow steps on an API use ${findModel(workflowModelId).name}.`] : []),
    ...(developers === null ? [] : [`The team has ${formatNumber(developers)} ${developers === 1 ? 'developer' : 'developers'}.`]),
  ];
}
