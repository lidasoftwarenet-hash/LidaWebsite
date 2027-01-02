import { actionButton, kpi, numberField, segmentedControl, selectField, sourceLink, switchField } from './controls.js';
import { calculatePlanPrice, calculateStack, createApiSourceId, findSourceCoverage, MONTHS_PER_YEAR } from './cost-engine.js';
import { html } from './dom.js';
import { findBenefits } from './findings.js';
import { formatList, formatMoney } from './format.js';
import { icon } from './icons.js';
import { findSourceName, findToolColor, sourceMark } from './marks.js';
import { API_CHANNELS, API_PROVIDERS, findPlan, findProduct, PRODUCTS, STAGES } from './plans.js';
import { describeStages, EVENTS, LIMIT_FREQUENCIES, listFallbacks, listResponses, simulatePull } from './plug-simulator.js';
import { createSampleState, FREQUENCIES, PAYERS } from './state.js';

const NOTE_LABELS = { fact: 'Known', assumption: 'Assumed', unknown: 'Unknown' };
const STOPPED_STATUSES = ['paused', 'uncovered'];
const STOP_DURATIONS = { limit: ' until the limit resets', outage: ' until it is back', cancelled: '' };
const STATUS_LABELS = { active: 'Running', uncertain: 'Not confirmed', idle: 'Not covered', paused: 'Stopped', uncovered: 'Not covered', moved: 'Moved', paid: 'Costs extra', upgraded: 'Higher plan' };
const UNCHANGED_LIMIT = 0.005;

const toOptions = (choices) => Object.entries(choices).map(([value, choice]) => ({ value, label: choice.label ?? choice }));
const toKey = (name) => name.toLowerCase().replaceAll(' ', '-');
const findStageName = (stageId) => STAGES.find(({ id }) => id === stageId).name.toLowerCase();
const isUnchanged = (difference) => Math.abs(difference) < UNCHANGED_LIMIT;

function findLaneHint(simulation, stages, hasSources) {
  if (!hasSources) return 'Point at a tool to preview its work';
  if (!simulation) return 'Drag a plug out, or press Pull. Thicker cables cost more.';
  return stages.some(({ status }) => STOPPED_STATUSES.includes(status)) ? 'Loose cables show what stops' : 'Every cable has a source';
}

export function boardView(state, drafts, view, date) {
  const simulation = state.pull ? simulatePull(state, state.pull, date) : null;
  const stages = simulation?.stages ?? describeStages(state);
  const hasSources = state.subscriptions.length + state.apiSpending.length > 0;
  return html`
    ${simulation ? simulationOpening(state, simulation) : opening(state, hasSources)}
    ${simulation ? simulationFigures(simulation) : stackFigures(state, stages, hasSources)}
    <section class="board${simulation ? ' is-simulating' : ''}${hasSources ? '' : ' is-empty'}${state.isSample ? ' is-sample' : ''}" id="board" aria-label="Patch bay: your tools and the work they cover">
      ${simulation ? simulationControls(state, simulation, drafts) : null}
      <svg class="cables" data-unmanaged aria-hidden="true"></svg>
      <div class="sources" id="sources">
        <h2>${hasSources ? 'Your tools' : 'Pick the tools you pay for'}</h2>
        ${hasSources ? html`<ul class="modules">${state.subscriptions.map((subscription) => subscriptionModule(state, subscription, drafts, view))}${state.apiSpending.map((entry) => apiModule(entry, drafts))}</ul>` : toolCabinet()}
      </div>
      <div class="lane" id="lane"><p>${findLaneHint(simulation, stages, hasSources)}</p><div class="trough">${hasSources ? null : sampleInvitation(state)}</div></div>
      <div class="stages" id="stages"><h2>The work they do</h2>
        <ol class="stage-list">${stages.map((stage) => stageRow(state, stage, simulation !== null))}</ol></div>
      ${hasSources && !simulation ? toolRail(state) : null}
      <svg class="previews" data-unmanaged aria-hidden="true"></svg>
    </section>
    ${hasSources ? compactEditors(state, drafts, simulation !== null) : null}
    ${simulation ? simulationNotes(simulation) : null}`;
}

function opening(state, hasSources) {
  return html`<header class="opening" id="opening">
    <div><h1>See what your AI tools cost, and what stops without them.</h1>
      <p>${hasSources ? 'Pull any plug to test losing a tool. Nothing you enter leaves this browser.' : 'Add your plans, get your real total, then pull a plug. No sign-up, and nothing leaves this browser.'}</p></div>
    ${state.isSample ? html`<div class="sample-flag" id="sample-flag"><p><strong>Sample data</strong><span>These are not your numbers.</span></p>${actionButton({ id: 'start-own', action: 'clear', label: 'Use my own tools', style: 'primary' })}</div>` : null}
  </header>`;
}

function stackFigures(state, stages, hasSources) {
  const { monthly, isLowerBound, unknownCount, employerMonthly } = calculateStack(state);
  const saving = findBenefits(state).reduce((sum, benefit) => sum + (benefit.saving ?? 0), 0);
  const coveredCount = stages.filter(({ sourceId }) => sourceId).length;
  const minimumText = isLowerBound ? `At least. ${unknownCount} ${unknownCount === 1 ? 'price is' : 'prices are'} missing` : null;
  const employerText = employerMonthly > 0 ? `Your employer pays ${formatMoney(employerMonthly)} more` : null;
  return html`<dl class="figures${hasSources ? '' : ' is-waiting'}" id="figures">
    ${kpi({ id: 'figure-month', label: state.isSample ? 'Sample cost a month' : 'You pay a month', amount: monthly, text: formatMoney(monthly), size: 'large', detail: minimumText ?? employerText ?? describeBudget(monthly, state.budget) ?? (hasSources ? 'Before tax' : 'Add a tool to start') })}
    ${kpi({ id: 'figure-year', label: 'A year at this rate', amount: monthly * MONTHS_PER_YEAR, text: formatMoney(monthly * MONTHS_PER_YEAR), detail: isLowerBound ? 'At least' : 'If nothing changes' })}
    ${kpi({ id: 'figure-saving', label: 'Savings to claim', amount: saving, text: formatMoney(saving), tone: saving > 0 ? 'good' : '', detail: saving > 0 ? html`<a href="#benefits">A month, see how</a>` : hasSources ? 'None found in these plans' : 'We check your plans' })}
    ${kpi({ id: 'figure-work', label: 'Work covered', text: `${coveredCount} of ${stages.length}`, detail: hasSources ? describeCoverage(stages) : 'Connect a tool' })}
  </dl>`;
}

function describeBudget(monthly, budget) {
  if (budget === null) return null;
  return monthly > budget ? `${formatMoney(monthly - budget)} over your budget` : `${formatMoney(budget - monthly)} under your ${formatMoney(budget)} budget`;
}

function describeCoverage(stages) {
  const missing = stages.filter(({ sourceId }) => !sourceId);
  return missing.length === 0 ? 'Everything has a tool' : `Missing ${formatList(missing.map(({ stageId }) => findStageName(stageId)))}`;
}

function simulationOpening(state, simulation) {
  const headline = `${simulation.product.name} ${EVENTS[state.pull.event].headline}.`;
  const outcome = describeOutcome(state, simulation);
  return html`<header class="opening is-simulating" id="opening">
    <div id="outcome" data-announcement="${headline} ${outcome} ${describeChange(simulation)}"><h1>${headline}</h1><p>${outcome}</p></div>
    ${actionButton({ id: 'plug-back', action: 'plug-back', label: `Plug ${simulation.product.name} back in`, style: 'primary', iconName: 'plug' })}
  </header>`;
}

function describeChange({ difference, after }) {
  const total = `${formatMoney(after.monthly)} a month${after.isLowerBound ? ' at least' : ''}`;
  return isUnchanged(difference) ? `Your bill does not change: ${total}.` : `${formatMoney(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'}: ${total}.`;
}

function describeOutcome(state, simulation) {
  const listStages = (statuses) => simulation.stages.filter(({ status, previousSourceId }) => previousSourceId === simulation.product.id && statuses.includes(status));
  const toNames = (stages) => formatList(stages.map(({ stageId }) => findStageName(stageId)));
  const stopped = listStages(STOPPED_STATUSES);
  const uncertain = listStages(['uncertain']);
  const continued = listStages(['moved', 'paid', 'upgraded']);
  const sentences = [];
  if (stopped.length) sentences.push(`You lose ${toNames(stopped)}${STOP_DURATIONS[state.pull.event]}.`);
  if (continued.length) sentences.push(`You keep ${toNames(continued)}.`);
  if (uncertain.length) sentences.push(`We cannot confirm ${toNames(uncertain)}.`);
  return sentences.length ? sentences.join(' ') : 'None of the work on your board stops.';
}

function simulationFigures({ before, after, difference, stages, extraCost }) {
  const stopped = stages.filter(({ status }) => STOPPED_STATUSES.includes(status));
  const essentialCount = stopped.filter(({ isEssential }) => isEssential).length;
  const direction = difference > 0 ? 'more' : 'less';
  const tone = isUnchanged(difference) ? '' : difference > 0 ? 'warning' : 'good';
  return html`<dl class="figures is-simulating" id="figures">
    ${kpi({ id: 'figure-month', label: 'You would pay a month', amount: after.monthly, text: formatMoney(after.monthly), size: 'large', tone, detail: after.isLowerBound && extraCost.kind === 'unknown' ? 'At least. Extra cost unknown' : isUnchanged(difference) ? `Same as today, ${formatMoney(before.monthly)}` : `${formatMoney(Math.abs(difference))} ${direction} than ${formatMoney(before.monthly)}` })}
    ${kpi({ id: 'figure-year', label: 'Over 12 months', amount: after.annual, text: formatMoney(after.annual), detail: isUnchanged(difference) ? 'No change' : `${formatMoney(Math.abs(after.annual - before.annual))} ${direction}` })}
    ${kpi({ id: 'figure-saving', label: 'Work that stops', text: `${stopped.length} of ${stages.length}`, tone: stopped.length ? 'critical' : 'good', detail: stopped.length ? 'See the loose cables' : 'Everything keeps running' })}
    ${kpi({ id: 'figure-work', label: 'Essential work at risk', text: String(essentialCount), tone: essentialCount ? 'critical' : '', detail: essentialCount ? formatList(stopped.filter(({ isEssential }) => isEssential).map(({ stageId }) => findStageName(stageId))) : 'None' })}
  </dl>`;
}

function simulationControls(state, simulation, drafts) {
  const { pull } = state;
  const responses = {
    wait: { label: pull.event === 'cancelled' ? 'Leave it' : 'Wait', iconName: 'wait' },
    switch: { label: 'Switch tools', iconName: 'switch' },
    pay: { label: pull.event === 'limit' ? 'Pay for extra' : 'Use an API key', iconName: 'pay' },
    upgrade: { label: `Upgrade to ${simulation.nextPlan?.name}`, iconName: 'upgrade' },
  };
  const events = { limit: 'Hit its limit', outage: 'Went offline', cancelled: 'I cancelled it' };
  const fallbacks = listFallbacks(state, pull.productId);
  return html`<div class="simulation-controls" id="simulation-controls">
    ${segmentedControl({ id: 'pull-event', legend: 'What happened?', options: Object.entries(events).map(([value, label]) => ({ value, label, iconName: value })), selected: pull.event })}
    ${segmentedControl({ id: 'pull-response', legend: 'What do you do?', options: listResponses(state, pull).map((value) => ({ value, ...responses[value] })), selected: pull.response })}
    <div class="follow-up" id="follow-up">
      ${pull.event === 'limit' ? selectField({ id: 'pull-frequency', field: 'pull-frequency', label: 'How often?', options: toOptions(LIMIT_FREQUENCIES), selected: pull.limitFrequency }) : null}
      ${pull.response === 'switch' ? selectField({ id: 'pull-fallback', field: 'pull-fallback', label: 'Switch to', options: fallbacks.map(({ productId, planId }) => ({ value: productId, label: `${findProduct(productId).name} ${findPlan(planId).name}` })), selected: pull.fallbackProductId }) : null}
      ${pull.response === 'pay' ? extraCostFields(pull, simulation, drafts) : null}
    </div>
  </div>`;
}

function extraCostFields(pull, { extraCost }, drafts) {
  const isLimit = pull.event === 'limit';
  const isEstimated = pull.usesLabEstimate && isLimit;
  return html`${isEstimated
    ? html`<p class="estimate" id="estimate"><span>Estimated extra</span><strong>${extraCost.amount === null ? 'Choose how often' : `${formatMoney(extraCost.amount)} a month`}</strong></p>`
    : numberField({ id: 'pull-extra', field: 'pull-extra', label: 'Extra cost a month', value: pull.extraCost, limit: 'price', draft: drafts.get('pull-extra'), prefix: '$', placeholder: 'Unknown' })}
    ${isLimit ? switchField({ id: 'pull-estimate', field: 'pull-estimate', label: 'Estimate from Agent Lab', isOn: pull.usesLabEstimate }) : null}`;
}

function simulationNotes({ notes }) {
  return html`<section class="notes" id="simulation-notes"><h2>What we know, and what we do not</h2>
    <dl>${Object.entries(NOTE_LABELS).map(([kind, label]) => {
      const matching = notes.filter((note) => note.kind === kind);
      return matching.length ? html`<div data-kind="${kind}"><dt>${label}</dt>${matching.map(({ text }) => html`<dd>${text}</dd>`)}</div>` : null;
    })}</dl></section>`;
}

function subscriptionModule(state, subscription, drafts, view) {
  const product = findProduct(subscription.productId);
  const { amount } = calculatePlanPrice(subscription);
  const isPulled = state.pull?.productId === product.id;
  const isCancelled = isPulled && state.pull.event === 'cancelled';
  const isOpen = view.openModule === product.id;
  return html`<li class="module${isPulled ? ' is-pulled' : ''}${isCancelled ? ' is-cancelled' : ''}" id="module-${product.id}" data-trace="${product.id}" data-tool="${product.id}">
    ${sourceMark(product.id)}
    <div class="module-body"><div class="module-title"><h3>${product.name}</h3><p class="price">${amount === null ? 'Unknown' : formatMoney(amount)}</p></div>
      <div class="module-controls">${subscriptionFields(subscription, '')}
        <button type="button" class="icon-button" id="toggle-${product.id}" data-action="toggle-details" data-target="${product.id}" aria-expanded="${isOpen}" aria-label="Price and details for ${product.name}" title="Price and details">${icon('settings')}</button></div></div>
    ${outletButton(product, isPulled)}
    ${isOpen ? subscriptionDetails(product, subscription, drafts, '') : null}
  </li>`;
}

function outletButton(product, isPulled) {
  const label = isPulled ? 'Plug in' : 'Pull';
  return html`<button type="button" class="outlet" id="pull-${product.id}" data-action="${isPulled ? 'plug-back' : 'pull'}" data-target="${product.id}" data-tool="${product.id}" aria-label="${label}: ${isPulled ? 'reconnect' : 'simulate losing'} ${product.name}"><span class="jack" data-outlet="${product.id}" data-tool="${product.id}"></span><span>${label}</span></button>`;
}

function subscriptionFields({ productId, planId, frequency }, prefix) {
  const product = findProduct(productId);
  return html`${selectField({ id: `${prefix}plan-${productId}`, field: 'plan', target: productId, label: `${product.name} plan`, isLabelHidden: true, selected: planId, options: product.plans.map(({ id, name, monthlyPrice }) => ({ value: id, label: monthlyPrice === null ? name : `${name}, ${formatMoney(monthlyPrice)}` })) })}
    ${selectField({ id: `${prefix}frequency-${productId}`, field: 'frequency', target: productId, label: `How often you use ${product.name}`, isLabelHidden: true, selected: frequency, options: toOptions(FREQUENCIES) })}`;
}

function subscriptionDetails(product, subscription, drafts, prefix) {
  const plan = findPlan(subscription.planId);
  const priceId = `${prefix}price-${product.id}`;
  return html`<div class="module-details" id="${prefix}details-${product.id}">
    <p class="hint">${product.formerNames.length ? `Formerly ${product.formerNames.join(', ')}. ` : ''}Comes with ${product.includes}. ${plan.allowance.statement}. ${sourceLink(product.sourceUrl, 'Official pricing')}</p>
    ${numberField({ id: priceId, field: 'price', target: product.id, label: 'What you really pay a month', value: subscription.priceOverride, limit: 'price', draft: drafts.get(priceId), prefix: '$', placeholder: 'List price', hint: 'For tax, discounts or older prices.' })}
    ${selectField({ id: `${prefix}payer-${product.id}`, field: 'payer', target: product.id, label: 'Who pays', options: toOptions(PAYERS), selected: subscription.payer })}
    ${plan.annualPrice !== null && subscription.priceOverride === null ? switchField({ id: `${prefix}annual-${product.id}`, field: 'annual', target: product.id, label: `Billed yearly, ${formatMoney(plan.annualPrice)}`, isOn: subscription.billing === 'annual' }) : null}
    ${actionButton({ id: `${prefix}remove-${product.id}`, action: 'remove', target: product.id, label: `Remove ${product.name}`, style: 'link' })}
  </div>`;
}

function apiModule(entry, drafts) {
  const sourceId = createApiSourceId(entry.provider);
  const key = toKey(entry.provider);
  return html`<li class="module is-api" id="module-api-${key}" data-trace="${sourceId}" data-tool="${findToolColor(sourceId)}">
    ${sourceMark(sourceId)}
    <div class="module-body"><div class="module-title"><h3>${findSourceName(sourceId)}</h3><p class="price">${entry.amount === null ? 'Unknown' : formatMoney(entry.amount)}</p></div>
      <div class="module-controls">${apiFields(entry, drafts, '')}<button type="button" class="icon-button" id="remove-${key}" data-action="remove" data-target="${sourceId}" aria-label="Remove ${findSourceName(sourceId)}" title="Remove">${icon('close')}</button></div></div>
    <span class="outlet is-fixed"><span class="jack" data-outlet="${sourceId}" data-tool="${findToolColor(sourceId)}"></span><span>API</span></span>
  </li>`;
}

function apiFields({ provider, amount, channel }, drafts, prefix) {
  const key = toKey(provider);
  const amountId = `${prefix}amount-${key}`;
  return html`${numberField({ id: amountId, field: 'api-amount', target: provider, label: 'Spending a month', value: amount, limit: 'price', draft: drafts.get(amountId), prefix: '$', placeholder: 'Unknown' })}
    ${selectField({ id: `${prefix}channel-${key}`, field: 'api-channel', target: provider, label: 'Used for', selected: channel, options: toOptions(API_CHANNELS) })}`;
}

function toolCabinet() {
  return html`<ul class="cabinet">${PRODUCTS.map((product) => {
    const entryPrice = Math.min(...product.plans.filter(({ monthlyPrice }) => monthlyPrice > 0).map(({ monthlyPrice }) => monthlyPrice));
    return html`<li><button type="button" class="tool" id="add-${product.id}" data-action="add" data-target="${product.id}" data-tool="${product.id}" data-preview="${product.id}">${sourceMark(product.id)}<span class="tool-text"><strong>${product.name}</strong><span>${product.formerNames.length ? `was ${product.formerNames[0]}` : `from ${formatMoney(entryPrice)}`}</span></span></button></li>`;
  })}</ul>${apiPicker(API_PROVIDERS)}`;
}

function apiPicker(providers) {
  if (providers.length === 0) return null;
  return html`<div class="api-picker"><p>Add API spending</p><ul>${providers.map(({ name }) => html`<li>${actionButton({ id: `add-api-${toKey(name)}`, action: 'add-api', target: name, label: name === 'Other API' ? 'Other' : name, accessibleName: `${name === 'Other API' ? 'Other' : name}: add API spending`, style: 'chip' })}</li>`)}</ul></div>`;
}

function toolRail(state) {
  const added = new Set(state.subscriptions.map(({ productId }) => productId));
  const addedProviders = new Set(state.apiSpending.map(({ provider }) => provider));
  const available = PRODUCTS.filter(({ id }) => !added.has(id));
  return html`<div class="rail" id="rail">
    ${available.length ? html`<div class="rail-tools"><p>Add a tool</p><ul>${available.map((product) => html`<li><button type="button" class="chip" id="add-${product.id}" data-action="add" data-target="${product.id}" data-tool="${product.id}" data-preview="${product.id}">${sourceMark(product.id)}${product.name}</button></li>`)}</ul></div>` : null}
    ${apiPicker(API_PROVIDERS.filter(({ name }) => !addedProviders.has(name)))}</div>`;
}

function sampleInvitation(state) {
  const sample = createSampleState(state);
  return html`<div class="invitation" id="invitation"><div class="invitation-marks">${sample.subscriptions.map(({ productId }) => sourceMark(productId))}${sourceMark(createApiSourceId(sample.apiSpending[0].provider))}</div>
    <p><strong>Just looking?</strong> Play with a ${formatMoney(calculateStack(sample).monthly)} a month sample.</p>
    ${actionButton({ id: 'load-sample', action: 'sample', label: 'Plug in a sample', style: 'primary', iconName: 'plug' })}</div>`;
}

function stageRow(state, stage, isSimulating) {
  const { id, name, explanation } = STAGES.find((candidate) => candidate.id === stage.stageId);
  const sourceIds = [...state.subscriptions.map(({ productId }) => productId), ...state.apiSpending.map(({ provider }) => createApiSourceId(provider))];
  return html`<li class="stage" id="stage-${id}" data-stage="${id}" data-status="${stage.status}"${stage.sourceId ? html` data-trace="${stage.sourceId}"` : null}>
    <span class="socket" data-socket="${id}" data-tool="${findToolColor(stage.sourceId)}" aria-hidden="true"></span>
    <span class="stage-icon">${icon(id)}</span>
    <div class="stage-body"><h3>${name}${stage.isEssential && isSimulating ? html` <span class="essential-mark">${icon('star')}Essential</span>` : null}</h3>
      ${isSimulating
        ? html`<p class="stage-result"><strong>${STATUS_LABELS[stage.status]}${stage.sourceId ? ` ${stage.status === 'moved' ? 'to' : 'on'} ${findSourceName(stage.sourceId)}` : ''}</strong><span>${stage.note}</span></p>`
        : sourceIds.length === 0 ? html`<p class="hint">${explanation}</p>` : stageSelect(state, stage, sourceIds, name)}</div>
    ${isSimulating || sourceIds.length === 0 ? null : html`<label class="essential" id="essential-${id}-label" title="Mark as essential"><input type="checkbox" id="essential-${id}" data-field="essential" data-target="${id}"${stage.isEssential ? html` checked` : null}>${icon('star')}<span class="visually-hidden">${name} is essential</span></label>`}
  </li>`;
}

function stageSelect(state, { stageId, sourceId: currentSourceId }, sourceIds, name) {
  const options = sourceIds.map((sourceId) => ({ sourceId, coverage: findSourceCoverage(state, sourceId, stageId) })).filter(({ coverage }) => coverage !== 'excluded')
    .map(({ sourceId, coverage }) => ({ value: sourceId, label: `${findSourceName(sourceId)}${coverage === 'unconfirmed' ? ' (not confirmed)' : ''}` }));
  return selectField({ id: `assign-${stageId}`, field: 'assign', target: stageId, label: `Tool for ${name.toLowerCase()}`, isLabelHidden: true, options: [{ value: 'none', label: 'Nothing connected' }, ...options], selected: currentSourceId ?? 'none' });
}

function compactEditors(state, drafts, isSimulating) {
  if (isSimulating) return null;
  return html`<section class="editors" id="editors"><h2>Adjust your tools</h2>
    ${state.subscriptions.map((subscription) => {
      const product = findProduct(subscription.productId);
      return html`<details id="editor-${product.id}"><summary>${sourceMark(product.id)}<span>${product.name} ${findPlan(subscription.planId).name}</span></summary><div class="editor-fields">${subscriptionFields(subscription, 'compact-')}${subscriptionDetails(product, subscription, drafts, 'compact-')}</div></details>`;
    })}
    ${state.apiSpending.map((entry) => {
      const sourceId = createApiSourceId(entry.provider);
      return html`<details id="editor-api-${toKey(entry.provider)}" open><summary>${sourceMark(sourceId)}<span>${findSourceName(sourceId)}</span></summary><div class="editor-fields">${apiFields(entry, drafts, 'compact-')}${actionButton({ id: `compact-remove-${toKey(entry.provider)}`, action: 'remove', target: sourceId, label: `Remove ${findSourceName(sourceId)}`, style: 'link' })}</div></details>`;
    })}</section>`;
}

export function listBoardStages(state, date) {
  return state.pull ? simulatePull(state, state.pull, date).stages : describeStages(state);
}

export function findCostShares(state) {
  const costs = calculateStack(state).lines.filter(({ amount }) => amount > 0);
  const largest = Math.max(1, ...costs.map(({ amount }) => amount));
  return new Map(costs.map(({ id, amount }) => [id, amount / largest]));
}
