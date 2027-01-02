import { lineChart, stackedBar } from './charts.js';
import { findAnnouncedChanges, findCacheWriteRule } from './cache-rules.js';
import { ACTIVE_LABS, actionButton, numberField, selectField, sourceLink, switchField } from './controls.js';
import { applyScenario, calculateAgentRun, calculateAllowanceCost, calculateBreakEvenSessions, calculatePlanPrice, calculateStack, calculateTokenCost,
  findModel, MONTHS_PER_YEAR, pricedModels, projectMonths } from './cost-engine.js';
import { html } from './dom.js';
import { formatDate, formatList, formatMoney, formatNumber } from './format.js';
import { findPlan, findProduct, PRODUCTS, STAGES } from './plans.js';
import { describeStages } from './plug-simulator.js';
import { MAXIMUM_SCENARIOS } from './state.js';
import { verified } from '../ai-selector/data.js';

const PLANNED_LABS = ['Workflow Lab', 'ROI Lab', 'Team Lab', 'Budget Optimizer'];
const COMPARED_MODEL_COUNT = 8;
const PART_NAMES = { read: 'Cached input', written: 'Cache writes', fresh: 'Input without cache', output: 'Output' };
const PERCENT = 100;
const LAB_VIEWS = { agent: agentLab, token: tokenLab, subscription: subscriptionLab, scenario: scenarioLab };

export function advancedView(state, drafts, date) {
  const stack = calculateStack(state);
  return html`<div class="advanced" id="advanced">
    <nav class="lab-navigation" aria-label="Labs"><ul>${Object.entries(ACTIVE_LABS).map(([id, name]) => html`<li><button type="button" id="lab-${id}" data-action="lab" data-target="${id}"${state.activeLab === id ? html` aria-current="true"` : null}>${name}</button></li>`)}</ul>
      <div class="planned"><p>Planned, not built yet</p><ul>${PLANNED_LABS.map((name) => html`<li>${name}</li>`)}</ul></div>
      <p class="stack-summary">Your stack: <strong>${stack.isLowerBound ? 'at least ' : ''}${formatMoney(stack.monthly)} a month</strong></p></nav>
    <div class="lab" id="lab-panel-${state.activeLab}">${LAB_VIEWS[state.activeLab](state, drafts, date)}</div>
  </div>`;
}

const modelOptions = pricedModels.map(({ id, name, provider }) => ({ value: id, label: `${provider}: ${name}` })).sort((first, second) => first.label.localeCompare(second.label));

function labNumber(drafts, field, target, label, value, limit, details = {}) {
  const id = `${field}-${target}`;
  return numberField({ id, field, target, label, value, limit, draft: drafts.get(id), ...details });
}

function priceSource(model, date) {
  const changes = findAnnouncedChanges(model, date);
  return html`<p class="hint">${model.name} prices from the AI Model Selector catalog, checked ${formatDate(verified)}.${model.sources?.[0] ? html` ${sourceLink(model.sources[0], 'Official pricing')}` : null}</p>
    ${changes.map(({ from, description }) => html`<p class="announced"><strong>Announced for ${formatDate(from)}:</strong> ${description}. Not used in this result.</p>`)}`;
}

function agentLab({ session }, drafts, date) {
  const model = findModel(session.modelId);
  const run = calculateAgentRun(session, date);
  const withoutCache = calculateAgentRun({ ...session, isCached: false }, date);
  const field = (target, label, limit, details) => labNumber(drafts, 'session', target, label, session[target], limit, details);
  return html`<header class="lab-header"><h1>What does one agent session cost?</h1><p>An agent sends the whole conversation again on every call. This shows how that adds up. The session is hypothetical until you enter your own numbers.</p></header>
  <div class="lab-layout">
    <form class="inputs" id="agent-inputs">
      ${selectField({ id: 'session-model', field: 'session-model', label: 'Model', options: modelOptions, selected: session.modelId })}
      ${field('calls', 'Model calls in a session', 'calls')}
      ${field('startTokens', 'Tokens at the start', 'tokens', { hint: 'Instructions, tools and first files.' })}
      ${field('growthTokens', 'Tokens added by each call', 'tokens')}
      ${field('outputTokens', 'Output tokens per call', 'tokens')}
      ${field('sessionsPerMonth', 'Sessions a month', 'sessions')}
      ${switchField({ id: 'session-cached', field: 'session-cached', label: 'Use prompt caching', isOn: session.isCached })}
      <details id="agent-more"><summary>Cache misses, retries and subagents</summary><div class="details-body">
        ${session.isCached ? field('cacheMissEvery', 'Cache expires every', 'missInterval', { suffix: 'calls', hint: '0 means it never expires during the session.' }) : null}
        ${field('retryPercent', 'Extra calls from retries', 'percent', { suffix: '%' })}
        ${field('subagents', 'Subagents', 'subagents')}
        ${session.subagents > 0 ? field('subagentCalls', 'Calls by each subagent', 'calls') : null}
      </div></details>
    </form>
    <div class="output" id="agent-output">${run.cost === null ? problemMessage(run.problem) : agentResult(session, run, withoutCache)}${priceSource(model, date)}${session.isCached ? cacheSource(model, date) : null}</div>
  </div>`;
}

function agentResult(session, run, withoutCache) {
  const calls = run.main.callCosts.map(({ call }) => call);
  const comparesCache = session.isCached && withoutCache.cost !== null;
  const series = [{ name: session.isCached ? 'With caching' : 'Without caching', tone: 'first', values: run.main.callCosts.map(({ cumulativeCost }) => cumulativeCost) }];
  if (comparesCache) series.push({ name: 'Without caching', tone: 'second', values: withoutCache.main.callCosts.map(({ cumulativeCost }) => cumulativeCost) });
  const parts = Object.entries(run.main.parts).filter(([, amount]) => amount > 0);
  const tones = { read: 'first', written: 'second', fresh: 'second', output: 'third' };
  return html`<div class="result-figure"><p class="hero-figure">${formatMoney(run.cost)}</p><p>a session, estimated. ${formatMoney(run.cost * session.sessionsPerMonth)} for ${formatNumber(session.sessionsPerMonth)} sessions a month.</p>
      ${comparesCache && withoutCache.cost > run.cost ? html`<p><strong>Caching cuts ${Math.round((1 - run.cost / withoutCache.cost) * PERCENT)}% of the cost.</strong> Without it, the session costs ${formatMoney(withoutCache.cost)}.</p>` : null}</div>
    <section id="agent-parts"><h2>Where the money goes</h2>${stackedBar(parts.map(([part, amount]) => ({ amount, tone: tones[part] })))}
      <ul class="part-list">${parts.map(([part, amount]) => html`<li><span class="swatch" data-tone="${tones[part]}" aria-hidden="true"></span><span>${PART_NAMES[part]}</span><span class="hint">${formatNumber(run.main.tokens[part])} tokens</span><span class="amount">${formatMoney(amount)}</span></li>`)}
      ${run.subagentCost > 0 ? html`<li><span class="swatch" data-tone="none" aria-hidden="true"></span><span>Subagents</span><span class="hint">not in the bar</span><span class="amount">${formatMoney(run.subagentCost)}</span></li>` : null}</ul></section>
    ${calls.length > 1 ? lineChart({ id: 'agent-chart', title: 'Total cost as the main session grows', positionName: 'Call', positions: calls, formatValue: formatMoney, series }) : null}`;
}

function cacheSource(model, date) {
  const rule = findCacheWriteRule(model, date);
  return rule ? html`<p class="hint">Cache writes cost ${rule.multiplier} times the input price and last ${rule.lifetime}. ${sourceLink(rule.sourceUrl, 'Official cache pricing')}</p>` : null;
}

const problemMessage = (problem) => html`<div class="unavailable"><h2>No price for this combination</h2><p>${problem}</p></div>`;

function tokenLab({ token }, drafts, date) {
  const model = findModel(token.modelId);
  const result = calculateTokenCost({ ...token, date });
  const field = (target, label, limit, details) => labNumber(drafts, 'token', target, label, token[target], limit, details);
  return html`<header class="lab-header"><h1>What does one API request cost?</h1><p>Enter the tokens in a typical request. Prices include long-context rates when your input is large enough.</p></header>
  <div class="lab-layout">
    <form class="inputs" id="token-inputs">
      ${selectField({ id: 'token-model', field: 'token-model', label: 'Model', options: modelOptions, selected: token.modelId })}
      ${field('inputTokens', 'Input tokens', 'tokens')}
      ${field('cachedTokens', 'Of those, read from cache', 'tokens', { hint: 'Cache writes are calculated in Agent Lab.' })}
      ${field('outputTokens', 'Output tokens', 'tokens', { hint: 'Include reasoning tokens.' })}
      ${field('requests', 'Requests a month', 'requests')}
    </form>
    <div class="output" id="token-output">${result.problem ? problemMessage(result.problem) : html`<div class="result-figure"><p class="hero-figure">${formatMoney(result.total)}</p><p>a month for ${formatNumber(token.requests)} requests, at ${formatMoney(result.perRequest)} each.</p></div>
      <table id="token-rates"><caption>Cost of one request</caption><thead><tr><th scope="col">Part</th><th scope="col" class="amount">Per million tokens</th><th scope="col" class="amount">This request</th></tr></thead><tbody>
        <tr><th scope="row">Input</th><td class="amount">${formatMoney(result.prices.input)}</td><td class="amount">${formatMoney(result.parts.input)}</td></tr>
        <tr><th scope="row">Cached input</th><td class="amount">${result.prices.cached === null ? 'Not listed' : formatMoney(result.prices.cached)}</td><td class="amount">${formatMoney(result.parts.cached)}</td></tr>
        <tr><th scope="row">Output</th><td class="amount">${formatMoney(result.prices.output)}</td><td class="amount">${formatMoney(result.parts.output)}</td></tr></tbody></table>
      ${modelComparison(token, date)}`}${priceSource(model, date)}</div>
  </div>`;
}

function modelComparison(token, date) {
  const provider = findModel(token.modelId).provider;
  const compared = pricedModels.filter((model) => model.provider === provider)
    .map((model) => ({ model, total: calculateTokenCost({ ...token, modelId: model.id, date }).total }))
    .filter(({ total }) => total !== null).sort((first, second) => first.total - second.total)
    .filter(({ model }, index) => index < COMPARED_MODEL_COUNT || model.id === token.modelId);
  if (compared.length < 2) return null;
  const largest = Math.max(...compared.map(({ total }) => total));
  return html`<table class="comparison" id="token-comparison"><caption>The same requests on ${provider} models, cheapest first</caption><thead><tr><th scope="col">Model</th><th scope="col"><span class="visually-hidden">Relative cost</span></th><th scope="col" class="amount">A month</th></tr></thead>
    <tbody>${compared.map(({ model, total }) => html`<tr class="${model.id === token.modelId ? 'is-selected' : ''}"><th scope="row">${model.name}</th><td class="bar-cell"><span class="bar" aria-hidden="true" style="width:${largest > 0 ? (total / largest) * PERCENT : 0}%"></span></td><td class="amount">${formatMoney(total)}</td></tr>`)}</tbody></table>
    <p class="hint">Price only. Models differ in quality and may use a different number of tokens for the same work.</p>`;
}

function subscriptionLab(state, drafts, date) {
  const plan = findPlan(state.breakEvenPlanId);
  const run = calculateAgentRun(state.session, date);
  const sessions = run.cost === null ? null : calculateBreakEvenSessions(plan.monthlyPrice, run.cost);
  const planOptions = PRODUCTS.flatMap((product) => product.plans.filter(({ monthlyPrice }) => monthlyPrice > 0).map(({ id, name, monthlyPrice }) => ({ value: id, label: `${product.name} ${name}, ${formatMoney(monthlyPrice)}` })));
  return html`<header class="lab-header"><h1>Is a subscription cheaper than paying per token?</h1><p>Compare a plan's price with the session in your Agent Lab, paid at API rates.</p></header>
  <div class="stacked-output">
    <section class="break-even" id="break-even">${selectField({ id: 'break-even-plan', field: 'break-even-plan', label: 'Plan', options: planOptions, selected: plan.id })}
      ${sessions === null ? problemMessage(run.problem ?? 'Enter a session with a cost above zero in Agent Lab.') : html`<div class="result-figure"><p class="hero-figure">${formatNumber(sessions)}</p><p>sessions a month on ${findModel(state.session.modelId).name} cost as much as the plan. Each one is ${formatMoney(run.cost)} at API rates.</p></div>`}
      <p class="hint">This compares prices only. The plan may not include that many sessions, because no session count is published for it. Listed allowance: ${plan.allowance.statement}.</p></section>
    ${allowanceSection(state, drafts)}
    ${growthSection(state, drafts)}
  </div>`;
}

function allowanceSection(state, drafts) {
  const subscription = state.subscriptions.find(({ planId }) => findPlan(planId).allowance.kind === 'money');
  const { amount } = subscription ? calculatePlanPrice(subscription) : {};
  if (!subscription || amount === undefined) return null;
  const plan = findPlan(subscription.planId);
  const cost = calculateAllowanceCost(amount, plan.allowance, state.allowanceUsage);
  return html`<section id="allowance"><h2>Your ${findProduct(subscription.productId).name} ${plan.name} credits</h2><p>${plan.allowance.statement}. GitHub can change the variable part.</p>
    <div class="inline-result">${numberField({ id: 'allowance-usage', field: 'allowance-usage', label: 'Credits you use in a month', value: state.allowanceUsage, limit: 'price', draft: drafts.get('allowance-usage'), prefix: '$' })}
    <p>You pay <strong>${formatMoney(cost.lowest)}${cost.highest > cost.lowest ? ` to ${formatMoney(cost.highest)}` : ''}</strong> a month${cost.highest > cost.lowest ? ', depending on the variable part' : ''}. Extra usage is charged only if you allow it.</p></div></section>`;
}

function growthSection(state, drafts) {
  const hasApiAmount = state.apiSpending.some(({ amount }) => amount > 0);
  const months = projectMonths(state, state.growthPercent);
  const total = months.reduce((sum, { monthly }) => sum + monthly, 0);
  return html`<section id="growth"><h2>If your API usage keeps growing</h2>${hasApiAmount ? html`<div class="inline-result">${numberField({ id: 'growth-percent', field: 'growth-percent', label: 'Growth a month', value: state.growthPercent, limit: 'growth', draft: drafts.get('growth-percent'), suffix: '%' })}
      <p>Your whole stack would cost <strong>${formatMoney(total)}</strong> over ${MONTHS_PER_YEAR} months. This is a projection, not what you pay today.</p></div>
      ${lineChart({ id: 'growth-chart', title: 'Projected monthly cost of your stack', positionName: 'Month', positions: months.map(({ month }) => month), formatValue: formatMoney, series: [{ name: 'A month', tone: 'first', values: months.map(({ monthly }) => monthly) }] })}`
    : html`<p class="hint">Add API spending in Simple mode to project it here.</p>`}</section>`;
}

function scenarioLab(state, drafts) {
  const current = calculateStack(state);
  const hasStack = current.lines.length > 0;
  return html`<header class="lab-header"><h1>What if you changed your stack?</h1><p>Scenarios are copies. Your real stack stays as it is.</p></header>
    ${hasStack ? html`<div class="scenario-grid" id="scenario-grid">
      <section class="scenario" id="scenario-current"><h2>Today</h2><p class="scenario-total">${formatMoney(current.monthly)}<span> a month${current.isLowerBound ? ', at least' : ''}</span></p><p>${formatMoney(current.monthly * MONTHS_PER_YEAR)} a year at this rate</p>
        <ul class="scenario-lines">${current.lines.map(({ label, amount }) => html`<li><span>${label}</span><span class="amount">${amount === null ? 'Unknown' : formatMoney(amount)}</span></li>`)}</ul></section>
      ${state.scenarios.map((scenario) => scenarioColumn(state, scenario, current, drafts))}
      ${state.scenarios.length < MAXIMUM_SCENARIOS ? html`<div class="scenario is-new" id="scenario-new">${actionButton({ id: 'add-scenario', action: 'add-scenario', label: state.scenarios.length ? 'Add another scenario' : 'Create a scenario', style: 'primary' })}</div>` : null}
    </div>` : html`<div class="unavailable"><h2>Your stack is empty</h2><p>Add your tools in Simple mode, then compare changes here.</p>${actionButton({ id: 'go-simple', action: 'go-simple', label: 'Open Simple mode', style: 'primary' })}</div>`}`;
}

function scenarioColumn(state, scenario, current, drafts) {
  const changedStack = applyScenario(state, scenario);
  const result = calculateStack(changedStack);
  const difference = result.monthly - current.monthly;
  const coveredToday = new Set(describeStages(state).filter(({ sourceId }) => sourceId).map(({ stageId }) => stageId));
  const lostStages = describeStages(changedStack).filter(({ stageId, sourceId }) => !sourceId && coveredToday.has(stageId)).map(({ stageId }) => STAGES.find(({ id }) => id === stageId).name.toLowerCase());
  const lostCredits = state.subscriptions.filter(({ productId, planId }) => findPlan(planId).includedApiCredit && losesCredit(scenario.planChanges[productId]))
    .map(({ planId }) => findPlan(planId).includedApiCredit);
  const target = String(scenario.id);
  return html`<section class="scenario" id="scenario-${target}"><h2>${scenario.name}</h2>
    <p class="scenario-total">${formatMoney(result.monthly)}<span> a month${result.isLowerBound ? ', at least' : ''}</span></p>
    <p>${Math.abs(difference) < 0.005 ? 'Same as today' : `${formatMoney(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'} a month, ${formatMoney(Math.abs(difference) * MONTHS_PER_YEAR)} a year`}</p>
    ${lostStages.length ? html`<p class="warning-text">No longer covered: ${formatList(lostStages)}.</p>` : null}
    ${lostCredits.map(({ amount, provider }) => html`<p class="warning-text">You lose $${amount} of included ${provider} API credits a month.</p>`)}
    <div class="scenario-fields">${state.subscriptions.map(({ productId, planId }) => selectField({ id: `scenario-${target}-${productId}`, field: 'scenario-plan', target: `${target}:${productId}`, label: findProduct(productId).name, selected: scenario.planChanges[productId] ?? 'same',
      options: [{ value: 'same', label: `Keep ${findPlan(planId).name}` }, ...findProduct(productId).plans.filter(({ id, monthlyPrice }) => id !== planId && monthlyPrice !== null).map(({ id, name, monthlyPrice }) => ({ value: id, label: `${name}, ${formatMoney(monthlyPrice)}` })), { value: 'removed', label: 'Remove it' }] }))}
      ${state.apiSpending.length ? labNumber(drafts, 'scenario-api', target, 'API usage', scenario.apiMultiplier, 'multiplier', { suffix: 'times today' }) : null}
      ${labNumber(drafts, 'scenario-price', target, 'Subscription price change', scenario.priceChangePercent, 'priceChange', { suffix: '%', hint: 'A what-if, not an announced price.' })}</div>
    ${actionButton({ id: `remove-scenario-${target}`, action: 'remove-scenario', target, label: 'Delete scenario', accessibleName: `Delete ${scenario.name}`, style: 'link' })}</section>`;
}

function losesCredit(planId) {
  return planId === 'removed' || (planId !== undefined && findPlan(planId).includedApiCredit === null);
}
