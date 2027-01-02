import { TOOL_ICONS } from '../ai-dev-radar/tool-icons.js';
import { actionButton, numberField, segmentedControl, selectField, sourceLink, switchField } from './controls.js';
import { calculatePlanPrice, calculateStack, createApiSourceId, findSourceCoverage, MONTHS_PER_YEAR } from './cost-engine.js';
import { html } from './dom.js';
import { formatList, formatMoney } from './format.js';
import { API_CHANNELS, API_PROVIDERS, findPlan, findProduct, PRODUCTS, STAGES } from './plans.js';
import { describeStages, EVENTS, LIMIT_FREQUENCIES, listFallbacks, listResponses, simulatePull } from './plug-simulator.js';
import { FREQUENCIES, PAYERS } from './state.js';

const NOTE_LABELS = { fact: 'Known', assumption: 'Assumed', unknown: 'Unknown' };
const STOPPED_STATUSES = ['paused', 'uncovered'];
const STOP_DURATIONS = { limit: ' until the limit resets', outage: ' until it is back', cancelled: '' };
const STATUS_LABELS = {
  active: 'Covered', uncertain: 'Not confirmed', idle: 'Not covered', paused: 'Stopped', uncovered: 'Not covered', moved: 'Moved', paid: 'Costs extra', upgraded: 'Higher plan',
};

const toOptions = (choices) => Object.entries(choices).map(([value, choice]) => ({ value, label: choice.label ?? choice }));
const findStageName = (stageId) => STAGES.find(({ id }) => id === stageId).name.toLowerCase();

export function findToolColor(sourceId) {
  if (!sourceId?.startsWith('api:')) return sourceId;
  return API_PROVIDERS.find(({ name }) => createApiSourceId(name) === sourceId)?.productId ?? 'other';
}

function findSourceName(sourceId) {
  if (!sourceId.startsWith('api:')) return findProduct(sourceId).name;
  const provider = sourceId.slice('api:'.length);
  return provider === 'Other API' ? provider : `${provider} API`;
}

function toolMark(product) {
  const icon = product.icon ? TOOL_ICONS[product.icon] : null;
  if (!icon) return html`<span class="mark" data-tool="${product.id}" aria-hidden="true">${product.monogram}</span>`;
  return html`<span class="mark" data-tool="${product.id}" aria-hidden="true"><svg viewBox="${icon.viewBox}">${icon.paths.map((path) => html`<path d="${path}"></path>`)}</svg></span>`;
}

export function boardView(state, drafts, date) {
  const simulation = state.pull ? simulatePull(state, state.pull, date) : null;
  const stages = simulation?.stages ?? describeStages(state);
  const hasSources = state.subscriptions.length + state.apiSpending.length > 0;
  return html`
    ${simulation ? simulationHeader(state, simulation, drafts) : stackHeader(state, hasSources)}
    <section class="board${simulation ? ' is-simulating' : ''}${hasSources ? '' : ' is-empty'}" id="board" aria-label="Your AI stack and the work it covers">
      <svg class="cables" data-unmanaged aria-hidden="true"></svg>
      <div class="sources" id="sources">
        <h2>${hasSources ? 'What you pay for' : 'Which tools do you use?'}</h2>
        <ul class="source-list">${state.subscriptions.map((subscription) => subscriptionRow(state, subscription, drafts))}
          ${state.apiSpending.map((entry) => apiRow(entry, drafts))}</ul>
        ${simulation ? null : toolPicker(state, hasSources)}
      </div>
      <div class="stages" id="stages">
        <h2>What you need it for</h2>
        <ol class="stage-list">${stages.map((stage) => stageRow(state, stage, simulation !== null))}</ol>
      </div>
    </section>
    ${simulation ? simulationNotes(simulation) : null}`;
}

function stackHeader(state, hasSources) {
  const stack = calculateStack(state);
  return html`<header class="opening" id="opening">
    <div><h1>What does your AI stack cost, and what if part of it stops?</h1>
      ${state.isSample ? html`<p class="sample-note">You are looking at a sample stack. ${actionButton({ id: 'start-own', action: 'clear', label: 'Start with my own tools', style: 'link' })}</p>` : null}</div>
    ${hasSources ? totalFigure(stack.monthly, stack.isLowerBound, describeTotal(stack)) : html`<div class="total is-waiting"><p>Pick a tool below to see your total.</p>
      ${actionButton({ id: 'load-sample', action: 'sample', label: 'Try a sample stack', style: 'primary' })}</div>`}
  </header>`;
}

function describeTotal({ monthly, isLowerBound, unknownCount, employerMonthly }) {
  const parts = [`a month, ${formatMoney(monthly * MONTHS_PER_YEAR)} a year at this rate`];
  if (isLowerBound) parts.push(`${unknownCount} ${unknownCount === 1 ? 'price is' : 'prices are'} missing, so this is a minimum`);
  if (employerMonthly > 0) parts.push(`Your employer pays another ${formatMoney(employerMonthly)}`);
  return parts;
}

function totalFigure(amount, isLowerBound, details) {
  return html`<div class="total" id="total"><p class="hero-figure">${isLowerBound ? html`<span class="at-least">at least</span>` : null}${formatMoney(amount)}</p>${details.map((detail) => html`<p>${detail}</p>`)}</div>`;
}

function simulationHeader(state, simulation, drafts) {
  const { before, after, difference } = simulation;
  const isUnchanged = Math.abs(difference) < 0.005;
  const change = isUnchanged ? 'Your bill does not change' : `${formatMoney(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'} a month`;
  const annual = isUnchanged ? `Still ${formatMoney(before.annual)} a year` : `${formatMoney(Math.abs(after.annual - before.annual))} ${difference > 0 ? 'more' : 'less'} over 12 months at this rate`;
  return html`<header class="opening is-simulating" id="opening">
    <div id="outcome"><h1>${simulation.product.name} ${EVENTS[state.pull.event].headline}.</h1><p class="outcome">${describeOutcome(state, simulation)}</p></div>
    <div class="total" id="total"><p class="hero-figure">${after.isLowerBound ? html`<span class="at-least">at least</span>` : null}${formatMoney(after.monthly)}</p>
      <p><strong>${change}</strong>${isUnchanged ? null : html`, from ${formatMoney(before.monthly)}`}</p><p>${annual}</p></div>
  </header>
  ${simulationControls(state, simulation, drafts)}`;
}

function describeOutcome(state, simulation) {
  const listStages = (statuses) => simulation.stages.filter(({ status, previousSourceId }) => previousSourceId === simulation.product.id && statuses.includes(status));
  const stopped = listStages(STOPPED_STATUSES);
  const uncertain = listStages(['uncertain']);
  const essential = stopped.filter(({ isEssential }) => isEssential);
  const continued = listStages(['moved', 'paid', 'upgraded']);
  const toNames = (stages) => formatList(stages.map(({ stageId }) => findStageName(stageId)));
  const sentences = [];
  if (stopped.length) sentences.push(`You lose ${toNames(stopped)}${STOP_DURATIONS[state.pull.event]}.`);
  if (essential.length) sentences.push(`You marked ${toNames(essential)} as essential.`);
  if (continued.length) sentences.push(`You keep ${toNames(continued)}.`);
  if (uncertain.length) sentences.push(`We cannot confirm ${toNames(uncertain)}.`);
  return sentences.length ? sentences.join(' ') : 'None of the work on your board stops.';
}

function simulationControls(state, simulation, drafts) {
  const { pull } = state;
  const responseLabels = {
    wait: pull.event === 'cancelled' ? 'Leave it uncovered' : 'Wait',
    switch: 'Switch tools',
    pay: pull.event === 'limit' ? 'Pay for extra usage' : 'Pay with an API key',
    upgrade: `Upgrade to ${simulation.nextPlan?.name}`,
  };
  const availableFallbacks = listFallbacks(state, pull.productId);
  return html`<section class="simulation-controls" id="simulation-controls" aria-label="Simulation">
    ${segmentedControl({ id: 'pull-event', legend: 'What happened', options: toOptions(EVENTS), selected: pull.event })}
    ${segmentedControl({ id: 'pull-response', legend: 'What you do next', options: listResponses(state, pull).map((value) => ({ value, label: responseLabels[value] })), selected: pull.response })}
    <div class="follow-up" id="follow-up">
      ${pull.event === 'limit' ? selectField({ id: 'pull-frequency', field: 'pull-frequency', label: 'How often does this happen?', options: toOptions(LIMIT_FREQUENCIES), selected: pull.limitFrequency }) : null}
      ${pull.response === 'switch' ? selectField({ id: 'pull-fallback', field: 'pull-fallback', label: 'Switch to', options: availableFallbacks.map(({ productId, planId }) => ({ value: productId, label: `${findProduct(productId).name} ${findPlan(planId).name}` })), selected: pull.fallbackProductId }) : null}
      ${pull.response === 'pay' ? extraCostFields(pull, simulation, drafts) : null}
      ${actionButton({ id: 'plug-back', action: 'plug-back', label: 'Plug it back in', style: 'primary' })}
    </div>
  </section>`;
}

function extraCostFields(pull, { extraCost }, drafts) {
  const canEstimate = pull.event === 'limit' && pull.limitFrequency !== 'unsure';
  const isEstimated = pull.usesLabEstimate && pull.event === 'limit';
  return html`${isEstimated
    ? html`<p class="estimate" id="estimate"><span>Estimated extra cost</span><strong>${extraCost.amount === null ? 'Say how often it happens' : `${formatMoney(extraCost.amount)} a month`}</strong></p>`
    : numberField({ id: 'pull-extra', field: 'pull-extra', label: 'Extra cost a month', value: pull.extraCost, limit: 'price', draft: drafts.get('pull-extra'), prefix: '$', placeholder: 'Unknown' })}
    ${canEstimate || isEstimated ? switchField({ id: 'pull-estimate', field: 'pull-estimate', label: 'Estimate from Agent Lab', isOn: pull.usesLabEstimate }) : null}`;
}

function simulationNotes({ notes }) {
  return html`<section class="notes" id="simulation-notes"><h2>What this is based on</h2>
    <dl>${Object.entries(NOTE_LABELS).map(([kind, label]) => {
      const matching = notes.filter((note) => note.kind === kind);
      return matching.length ? html`<div><dt>${label}</dt>${matching.map(({ text }) => html`<dd>${text}</dd>`)}</div>` : null;
    })}</dl></section>`;
}

function subscriptionRow(state, subscription, drafts) {
  const product = findProduct(subscription.productId);
  const { amount } = calculatePlanPrice(subscription);
  const isPulled = state.pull?.productId === product.id;
  const isCancelled = isPulled && state.pull.event === 'cancelled';
  const pullLabel = isPulled ? 'Plug back in' : 'Pull the plug';
  return html`<li class="source${isPulled ? ' is-pulled' : ''}${isCancelled ? ' is-cancelled' : ''}" id="source-${product.id}">
    ${toolMark(product)}
    <div class="source-body">
      <div class="source-title"><h3>${product.name}</h3><p class="price">${amount === null ? 'Price unknown' : formatMoney(amount)}</p></div>
      <div class="source-choices">
        ${selectField({ id: `plan-${product.id}`, field: 'plan', target: product.id, label: `${product.name} plan`, isLabelHidden: true, selected: subscription.planId, options: product.plans.map(({ id, name, monthlyPrice }) => ({ value: id, label: monthlyPrice === null ? name : `${name}, ${formatMoney(monthlyPrice)}` })) })}
        ${selectField({ id: `frequency-${product.id}`, field: 'frequency', target: product.id, label: `How often you use ${product.name}`, isLabelHidden: true, selected: subscription.frequency, options: toOptions(FREQUENCIES) })}
      </div>
      ${subscriptionDetails(product, subscription, drafts)}
    </div>
    <button type="button" class="outlet" id="pull-${product.id}" data-action="${isPulled ? 'plug-back' : 'pull'}" data-target="${product.id}" data-outlet="${product.id}" data-tool="${product.id}" aria-label="${pullLabel}: ${product.name}"><span>${pullLabel}</span></button>
  </li>`;
}

function subscriptionDetails(product, subscription, drafts) {
  const plan = findPlan(subscription.planId);
  const priceId = `price-${product.id}`;
  return html`<details id="details-${product.id}"><summary>Price and details</summary><div class="details-body">
    <p class="hint">${product.formerNames.length ? `Formerly ${product.formerNames.join(', ')}. ` : ''}Comes with ${product.includes}. ${plan.allowance.statement}. ${sourceLink(product.sourceUrl, 'Official pricing')}</p>
    ${numberField({ id: priceId, field: 'price', target: product.id, label: 'What you really pay a month', value: subscription.priceOverride, limit: 'price', draft: drafts.get(priceId), prefix: '$', placeholder: 'List price', hint: 'For tax, discounts or older prices.' })}
    ${plan.annualPrice !== null && subscription.priceOverride === null ? switchField({ id: `annual-${product.id}`, field: 'annual', target: product.id, label: `Billed yearly, ${formatMoney(plan.annualPrice)}`, isOn: subscription.billing === 'annual' }) : null}
    ${selectField({ id: `payer-${product.id}`, field: 'payer', target: product.id, label: 'Who pays', options: toOptions(PAYERS), selected: subscription.payer })}
    ${actionButton({ id: `remove-${product.id}`, action: 'remove', target: product.id, label: `Remove ${product.name}`, style: 'link' })}
  </div></details>`;
}

function apiRow(entry, drafts) {
  const sourceId = createApiSourceId(entry.provider);
  const key = entry.provider.toLowerCase().replaceAll(' ', '-');
  const product = findProduct(findToolColor(sourceId));
  const name = findSourceName(sourceId);
  return html`<li class="source is-api" id="source-api-${key}">
    <span class="mark" data-tool="${product?.id ?? 'other'}" aria-hidden="true">{ }</span>
    <div class="source-body">
      <div class="source-title"><h3>${name}</h3></div>
      <div class="source-choices is-api">
        ${numberField({ id: `amount-${key}`, field: 'api-amount', target: entry.provider, label: 'Spending a month', value: entry.amount, limit: 'price', draft: drafts.get(`amount-${key}`), prefix: '$', placeholder: 'Unknown' })}
        ${selectField({ id: `channel-${key}`, field: 'api-channel', target: entry.provider, label: 'What it is for', selected: entry.channel, options: toOptions(API_CHANNELS) })}
      </div>
      ${actionButton({ id: `remove-${key}`, action: 'remove', target: sourceId, label: 'Remove', accessibleName: `Remove ${name}`, style: 'link' })}
    </div>
    <span class="outlet is-fixed" data-outlet="${sourceId}" data-tool="${product?.id ?? 'other'}" aria-hidden="true"></span>
  </li>`;
}

function toolPicker(state, hasSources) {
  const addedProducts = new Set(state.subscriptions.map(({ productId }) => productId));
  const addedProviders = new Set(state.apiSpending.map(({ provider }) => provider));
  const available = PRODUCTS.filter(({ id }) => !addedProducts.has(id));
  const providers = API_PROVIDERS.filter(({ name }) => !addedProviders.has(name));
  const choices = html`<ul class="tool-grid">${available.map((product) => html`<li><button type="button" class="tool" id="add-${product.id}" data-action="add" data-target="${product.id}">${toolMark(product)}<span><strong>${product.name}</strong><span>${describeProduct(product)}</span></span></button></li>`)}</ul>
    ${providers.length ? html`<div class="api-picker"><p>Paying for API usage too?</p><ul>${providers.map(({ name }) => html`<li>${actionButton({ id: `add-api-${name.toLowerCase().replaceAll(' ', '-')}`, action: 'add-api', target: name, label: name, accessibleName: `${name}: add API spending`, style: 'link' })}</li>`)}</ul></div>` : null}`;
  return hasSources ? html`<details class="picker" id="picker"><summary>Add a tool or API</summary>${choices}</details>` : html`<div class="picker" id="first-picker">${choices}</div>`;
}

function describeProduct({ formerNames, includes }) {
  return formerNames.length ? `formerly ${formerNames[0]}` : `with ${includes}`;
}

function stageRow(state, stage, isSimulating) {
  const { id, name, explanation } = STAGES.find((candidate) => candidate.id === stage.stageId);
  const sourceIds = [...state.subscriptions.map(({ productId }) => productId), ...state.apiSpending.map(({ provider }) => createApiSourceId(provider))];
  const options = sourceIds.filter((sourceId) => findSourceCoverage(state, sourceId, id) !== 'excluded')
    .map((sourceId) => ({ value: sourceId, label: `${findSourceName(sourceId)}${findSourceCoverage(state, sourceId, id) === 'unconfirmed' ? ' (not confirmed)' : ''}` }));
  const shownSource = stage.sourceId ?? '';
  return html`<li class="stage" id="stage-${id}" data-status="${stage.status}">
    <span class="socket" data-socket="${id}" data-tool="${findToolColor(shownSource)}" aria-hidden="true"></span>
    <div class="stage-body"><h3>${name}</h3>
      ${isSimulating
        ? html`<p class="stage-result"><strong>${STATUS_LABELS[stage.status]}${stage.sourceId ? ` · ${findSourceName(stage.sourceId)}` : ''}</strong><span>${stage.note}</span></p>`
        : sourceIds.length === 0 ? html`<p class="hint">${explanation}</p>`
          : selectField({ id: `assign-${id}`, field: 'assign', target: id, label: `Tool for ${name.toLowerCase()}`, isLabelHidden: true, options: [{ value: 'none', label: 'Nothing yet' }, ...options], selected: stage.sourceId ?? 'none' })}
    </div>
    ${isSimulating ? (stage.isEssential ? html`<p class="essential-mark">Essential</p>` : null)
      : sourceIds.length ? switchField({ id: `essential-${id}`, field: 'essential', target: id, label: html`Essential<span class="visually-hidden">: ${name}</span>`, isOn: stage.isEssential }) : null}
  </li>`;
}

export function listBoardStages(state, date) {
  return state.pull ? simulatePull(state, state.pull, date).stages : describeStages(state);
}

