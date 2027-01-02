import { lineChart } from './charts.js';
import { kpi, numberField, selectField } from './controls.js';
import { calculateAllowanceCost, calculateBreakEvenSessions, calculatePlanPrice, calculateStack, estimateAgentRun, findModel, MONTHS_PER_YEAR, projectMonths } from './cost-engine.js';
import { html } from './dom.js';
import { formatEstimate, formatMoney, formatNumber, formatTotal } from './format.js';
import { contextNotice, explanation, labHeader, labNumber, missingCacheNotice, missingPriceNotice, priceOrigin, resultNotice } from './lab-parts.js';
import { findPlan, findProduct, PRODUCTS } from './plans.js';

const CHART_STEPS = 40;
const CHART_MARGIN = 1.15;
const planOptions = PRODUCTS.flatMap((product) => product.plans.filter(({ monthlyPrice }) => monthlyPrice > 0)
  .map(({ id, name, monthlyPrice }) => ({ value: id, label: `${product.name} ${name}, ${formatMoney(monthlyPrice)}` })));

export function subscriptionLab(state, drafts, view, date) {
  const { session, customPrices } = state;
  const plan = findPlan(state.breakEvenPlanId);
  const model = findModel(session.modelId);
  const { run, cacheProblem, contextProblem, callLimit } = estimateAgentRun(session, date, customPrices);
  const hasCost = run.cost > 0;
  const countedCalls = contextProblem ? `first ${formatNumber(callLimit)}` : formatNumber(session.calls);
  return html`${labHeader('subscription', 'Plan or pay per token?', 'Find the point where a flat monthly plan costs less than paying API rates for the same sessions.')}
  <div class="lab-layout">
    <form class="inputs" id="subscription-inputs">
      ${selectField({ id: 'break-even-plan', field: 'break-even-plan', label: 'Plan', options: planOptions, selected: plan.id })}
      ${labNumber(drafts, 'session', 'sessionsPerMonth', 'Your sessions a month', session.sessionsPerMonth, 'sessions', { id: 'plan-sessions', unit: 'sessions' })}
      <p class="linked-session"><strong>${hasCost ? `${formatEstimate(run.cost)} a session` : 'No session price'}</strong><span>${countedCalls} calls on ${model.name}${cacheProblem ? ', without caching' : ''}</span><button type="button" class="link" id="edit-session" data-action="lab" data-target="agent">Change in Agent Lab</button></p>
    </form>
    <div class="output" id="subscription-output">${contextProblem ? contextNotice('session', contextProblem, callLimit === 0 ? 'Even the first call does not fit, so the session has no cost.' : `The comparison uses the first ${formatNumber(callLimit)} calls, which still fit.`) : null}
      ${cacheProblem ? missingCacheNotice('session', model, cacheProblem, date) : null}
      ${run.problem?.kind === 'price' ? missingPriceNotice('session', model, run.problem) : null}
      ${run.cost === 0 ? resultNotice({ id: 'session-free', title: 'This session costs nothing', text: 'Enter a session with a cost above zero in Agent Lab to find the break-even point.' }) : null}
      ${hasCost ? breakEvenResult(session, plan, run.cost) : planPriceOnly(plan)}
      ${allowanceSection(state, drafts)}${growthSection(state, drafts)}
      ${explanation('subscription-explanation', 'Compares prices only. A plan can stop you before you reach this many sessions.', [
        { term: 'Break-even', text: 'The plan price divided by the cost of one Agent Lab session, rounded up.' },
        { term: 'Plan limits', text: `${plan.allowance.statement}. No session count is published.` },
        { term: 'Growth', text: 'Only API spending grows. Plan prices stay the same.' },
        { term: 'Prices', text: priceOrigin(model, customPrices) }])}</div>
  </div>`;
}

const planPriceFigure = (plan) => kpi({ id: 'break-even-plan-price', label: 'With the plan', amount: plan.monthlyPrice, text: formatMoney(plan.monthlyPrice), detail: `${formatMoney(plan.monthlyPrice * MONTHS_PER_YEAR)} a year` });

const planPriceOnly = (plan) => html`<dl class="figures" id="break-even">
  ${planPriceFigure(plan)}
  ${kpi({ id: 'break-even-sessions', label: 'Break-even', text: 'Unknown', detail: 'Needs a session cost' })}</dl>`;

function breakEvenResult(session, plan, costPerSession) {
  const breakEven = calculateBreakEvenSessions(plan.monthlyPrice, costPerSession);
  const payPerUse = costPerSession * session.sessionsPerMonth;
  const difference = Math.abs(payPerUse - plan.monthlyPrice);
  const isPlanCheaper = payPerUse > plan.monthlyPrice;
  const largestCount = Math.ceil(Math.max(breakEven * 2, session.sessionsPerMonth * CHART_MARGIN));
  const interval = Math.ceil(largestCount / CHART_STEPS);
  const positions = Array.from({ length: Math.ceil(largestCount / interval) + 1 }, (_, index) => index * interval);
  return html`<dl class="figures" id="break-even">
      ${kpi({ id: 'break-even-sessions', label: 'Break-even', text: formatNumber(breakEven), size: 'large', detail: 'sessions a month' })}
      ${planPriceFigure(plan)}
      ${kpi({ id: 'break-even-api', label: 'Paying per token', amount: payPerUse, text: formatEstimate(payPerUse), detail: `${formatEstimate(payPerUse * MONTHS_PER_YEAR)} a year` })}</dl>
    <section class="panel" id="break-even-panel"><h2>${isPlanCheaper ? `At ${formatNumber(session.sessionsPerMonth)} sessions, the plan costs ${formatEstimate(difference)} less` : `At ${formatNumber(session.sessionsPerMonth)} sessions, paying per token costs ${formatEstimate(difference)} less`}</h2>
      ${isPlanCheaper ? html`<p class="hint">Only if the plan lets you run that many. Its real limit is not published.</p>` : null}
      ${lineChart({ id: 'break-even-chart', title: 'Monthly cost by number of sessions', positionName: 'Sessions', positions, formatValue: formatEstimate,
        markers: [{ kind: 'even', share: breakEven / positions.at(-1), label: `Break-even ${formatNumber(breakEven)}` }, { kind: 'current', share: session.sessionsPerMonth / positions.at(-1), label: `You ${formatNumber(session.sessionsPerMonth)}` }],
        series: [{ name: 'Paying per token', tone: 'second', values: positions.map((count) => count * costPerSession) }, { name: 'Plan price', tone: 'first', values: positions.map(() => plan.monthlyPrice) }] })}</section>`;
}

function allowanceSection(state, drafts) {
  const subscription = state.subscriptions.find(({ planId }) => findPlan(planId).allowance.kind === 'money');
  const amount = subscription ? calculatePlanPrice(subscription).amount : null;
  if (amount === null) return null;
  const plan = findPlan(subscription.planId);
  const { lowest, highest } = calculateAllowanceCost(amount, plan.allowance, state.allowanceUsage);
  const isRange = highest > lowest;
  return html`<section class="panel" id="allowance"><h2>Your ${findProduct(subscription.productId).name} ${plan.name} credits</h2><p class="hint">${plan.allowance.statement}. GitHub can change the variable part.</p>
    <div class="inline-result">${numberField({ id: 'allowance-usage', field: 'allowance-usage', label: 'Credits you use a month', value: state.allowanceUsage, limit: 'price', draft: drafts.get('allowance-usage'), prefix: '$' })}
    <p>You pay <strong>${formatMoney(lowest)}${isRange ? ` to ${formatMoney(highest)}` : ''}</strong> a month${isRange ? ', depending on the variable part' : ''}. Extra usage is charged only if you allow it.</p></div></section>`;
}

function growthSection(state, drafts) {
  if (!state.apiSpending.some(({ amount }) => amount > 0)) return null;
  const months = projectMonths(state, state.growthPercent);
  const total = months.reduce((sum, { monthly }) => sum + monthly, 0);
  const { isLowerBound } = calculateStack(state);
  return html`<section class="panel" id="growth"><h2>If your API usage keeps growing</h2>
    <div class="inline-result">${labNumber(drafts, 'growth-percent', 'growthPercent', 'Growth a month', state.growthPercent, 'growth', { id: 'growth-percent', suffix: '%', unit: 'percent' })}
      <p>Your whole stack would cost <strong>${formatTotal(Math.round(total), isLowerBound)}</strong> over ${MONTHS_PER_YEAR} months. This is a projection.${isLowerBound ? ' A price is missing, so it is a minimum.' : ''}</p></div>
    ${lineChart({ id: 'growth-chart', title: 'Projected monthly cost of your stack', positionName: 'Month', positions: months.map(({ month }) => month), formatValue: formatEstimate, series: [{ name: 'Your stack', tone: 'first', isFilled: true, values: months.map(({ monthly }) => monthly) }] })}</section>`;
}
