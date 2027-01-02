import { actionButton, kpi, numberField, segmentedControl, selectField, sourceLink, switchField, textField } from './controls.js';
import { calculatePlanPrice, calculateStack, createApiSourceId, findSourceCoverage, listMissingPrices, MONTHS_PER_YEAR } from './cost-engine.js';
import { html } from './dom.js';
import { findBenefits } from './findings.js';
import { formatEstimate, formatList, formatMoney, formatPrice, formatTotal } from './format.js';
import { icon } from './icons.js';
import { findSourceName, findToolColor, sourceMark } from './marks.js';
import { API_CHANNELS, API_PROVIDERS, CUSTOM_NAME_LENGTH, findPlan, findProduct, isCustomProduct, nameSubscription, PRODUCTS, STAGES } from './plans.js';
import { describeStages, EVENTS, LIMIT_FREQUENCIES, listFallbacks, listResponses, simulatePull } from './plug-simulator.js';
import { createSampleState, FREQUENCIES, PAYERS } from './state.js';

const NOTE_LABELS = { fact: 'Known', assumption: 'Assumed', unknown: 'Unknown' };
const STOPPED_STATUSES = ['paused', 'uncovered'];
const STOP_DURATIONS = { limit: ' until the limit resets', outage: ' until it is back', cancelled: '' };
const STATUS_LABELS = { active: 'Running', uncertain: 'Not confirmed', idle: 'No tool yet', paused: 'Stopped', uncovered: 'Left without a tool', moved: 'Moved', paid: 'Costs extra', upgraded: 'Higher plan' };
const UNCHANGED_LIMIT = 0.005;
const FEW_SOURCES = 2;
const DENSE_SOURCES = 5;
const COST_SCALE_FLOOR = 60;

const toOptions = (choices) => Object.entries(choices).map(([value, choice]) => ({ value, label: choice.label ?? choice }));
export const toKey = (name) => name.toLowerCase().replaceAll(/[ :]/g, '-');
const findStageName = (stageId) => STAGES.find(({ id }) => id === stageId).name.toLowerCase();
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const nameStages = (stages) => capitalize(formatList(stages.map(({ stageId }) => findStageName(stageId))));
const isUnchanged = (difference) => Math.abs(difference) < UNCHANGED_LIMIT;

export function boardView(state, drafts, view, date) {
  const simulation = state.pull ? simulatePull(state, state.pull, date) : null;
  const stages = simulation?.stages ?? describeStages(state);
  const sourceCount = state.subscriptions.length + state.apiSpending.length;
  const hasSources = sourceCount > 0;
  const layout = hasSources ? (sourceCount <= FEW_SOURCES ? 'has-few' : 'has-many') : 'is-empty';
  return html`
    ${simulation ? simulationOpening(state, simulation) : opening(state, hasSources)}
    ${simulation ? simulationFigures(simulation) : stackFigures(state, stages, hasSources)}
    <section class="board ${layout}${simulation ? ' is-simulating' : ''}" id="board" aria-label="Patch bay: your tools and the work they cover">
      ${simulation ? simulationControls(state, simulation, drafts) : null}
      <svg class="previews" data-unmanaged aria-hidden="true"></svg>
      <div class="sources" id="sources">
        <div class="sources-header"><h2>${hasSources ? 'Your tools' : 'Pick the tools you pay for'}</h2>${sourceCount >= DENSE_SOURCES && !simulation ? focusControl(state, view) : null}</div>
        ${hasSources ? html`<ul class="modules">${state.subscriptions.map((subscription) => subscriptionModule(state, subscription, drafts, view, sourceCount >= DENSE_SOURCES))}${state.apiSpending.map((entry) => apiModule(entry, drafts, view))}</ul>` : toolCabinet(view)}
      </div>
      <div class="lane" id="lane"><p>${findLaneHint(simulation, stages, hasSources, view.tracedSource)}</p></div>
      ${stageColumn(state, stages, hasSources, simulation !== null)}
      ${simulation ? simulationNotes(simulation) : hasSources ? toolRail(state, view) : null}
      <svg class="cables" data-unmanaged aria-hidden="true"></svg>
    </section>
    ${hasSources && !simulation ? compactEditors(state, drafts) : null}`;
}

const cableLegend = () => html`<p class="legend-note" id="cable-legend">A thicker cable means the whole tool costs more, not that one job does. Dashed cables are API spending.</p>`;

function focusControl(state, view) {
  const sourceIds = [...state.subscriptions.map(({ productId }) => productId), ...state.apiSpending.map(({ provider }) => createApiSourceId(provider))];
  return selectField({ id: 'focus', field: 'focus', label: 'Focus on one tool', isLabelHidden: true, selected: view.tracedSource ?? 'all', options: [{ value: 'all', label: 'Show all tools' }, ...sourceIds.map((sourceId) => ({ value: sourceId, label: `Focus on ${findSourceName(sourceId)}` }))] });
}

function findLaneHint(simulation, stages, hasSources, tracedSource) {
  if (tracedSource) return `Showing ${findSourceName(tracedSource)}. Select it again to stop.`;
  if (!hasSources) return 'Each tool connects to its work';
  if (!simulation) return 'Drag a plug out, or press Pull';
  return stages.some(({ status }) => STOPPED_STATUSES.includes(status)) ? 'Loose cables show what stops' : 'Every cable has a source';
}

function opening(state, hasSources) {
  return html`<header class="opening" id="opening">
    <div><h1>See what your AI tools cost, and what stops without them.</h1>
      <p>${hasSources ? 'Pull any plug to test losing a tool. Nothing you enter leaves this browser.' : 'Add your plans, see your total, then pull a plug. No sign-up, and nothing leaves this browser.'}</p></div>
    ${state.isSample ? html`<div class="sample-flag" id="sample-flag"><p><strong>Sample data</strong><span>These are not your numbers.</span></p>${actionButton({ id: 'start-own', action: 'clear', label: 'Use my own tools', style: 'primary' })}</div>` : null}
    ${hasSources ? null : sampleInvitation(state)}
  </header>`;
}

function stackFigures(state, stages, hasSources) {
  const { monthly, isLowerBound, employerMonthly } = calculateStack(state);
  const isUnknown = isLowerBound && monthly === 0;
  const saving = findBenefits(state).reduce((sum, benefit) => sum + (benefit.saving ?? 0), 0);
  const coveredCount = stages.filter(({ sourceId }) => sourceId).length;
  const employerText = employerMonthly > 0 ? `Your employer pays ${formatMoney(employerMonthly)} more` : null;
  const freeText = hasSources && monthly === 0 && employerMonthly === 0 ? 'Only free plans so far' : null;
  return html`<dl class="figures${hasSources ? '' : ' is-waiting'}" id="figures">
    ${kpi({ id: 'figure-month', label: state.isSample ? 'Sample cost a month' : 'You pay a month', amount: isUnknown ? undefined : monthly, text: formatTotal(monthly, isLowerBound), size: 'large', tone: isUnknown ? 'warning' : '', detail: isLowerBound ? missingPriceButton(state) : employerText ?? freeText ?? describeBudget(monthly, state.budget) ?? (hasSources ? 'Before tax' : 'Add a tool to start') })}
    ${kpi({ id: 'figure-year', label: 'A year at this rate', amount: isUnknown ? undefined : monthly * MONTHS_PER_YEAR, text: formatTotal(monthly * MONTHS_PER_YEAR, isLowerBound), detail: isLowerBound ? 'Needs every price' : 'If nothing changes' })}
    ${kpi({ id: 'figure-saving', label: 'Savings to claim', amount: saving, text: formatMoney(saving), tone: saving > 0 ? 'good' : '', detail: saving > 0 ? html`<a href="#benefits">A month, see how</a>` : hasSources ? 'None found in these plans' : 'We check your plans' })}
    ${kpi({ id: 'figure-work', label: 'Needed work covered', text: stages.length ? `${coveredCount} of ${stages.length}` : 'None', detail: describeCoverage(stages, hasSources) })}
  </dl>`;
}

function missingPriceButton(state) {
  const missing = listMissingPrices(state);
  const label = missing.length === 1 ? `Add the ${findSourceName(missing[0])} price` : `Add ${missing.length} missing prices`;
  return actionButton({ id: 'figure-missing', action: 'fill-price', target: missing[0], label, style: 'link' });
}

function describeBudget(monthly, budget) {
  if (budget === null) return null;
  return monthly > budget ? `${formatMoney(monthly - budget)} over your budget` : `${formatMoney(budget - monthly)} under your ${formatMoney(budget)} budget`;
}

function describeCoverage(stages, hasSources) {
  if (stages.length === 0) return 'Choose the work you need';
  if (!hasSources) return 'Add a tool to cover it';
  const open = stages.filter(({ sourceId }) => !sourceId);
  return open.length === 0 ? 'Everything you need has a tool' : `No tool yet for ${formatList(open.map(({ stageId }) => findStageName(stageId)))}`;
}

function simulationOpening(state, simulation) {
  const headline = `${simulation.product.name} ${EVENTS[state.pull.event].headline}.`;
  const outcome = describeOutcome(state, simulation);
  return html`<header class="opening is-simulating" id="opening">
    <div id="outcome" data-announcement="${headline} ${outcome} ${describeChange(simulation)}"><h1>${headline}</h1><p>${outcome}</p></div>
    ${actionButton({ id: 'plug-back', action: 'plug-back', label: `Plug ${simulation.product.name} back in`, style: 'primary', iconName: 'plug' })}
  </header>`;
}

function describeChange({ product, difference, isDifferenceKnown, after, extraCost }) {
  const total = `${formatTotal(after.monthly, after.isLowerBound)} a month`;
  if (!isDifferenceKnown) return extraCost.kind === 'unknown' ? 'The extra cost is not known yet, so the new total is a minimum.' : `The ${product.name} price is missing, so we cannot tell how much you save.`;
  if (isUnchanged(difference)) return after.isLowerBound && after.monthly === 0 ? 'Your bill does not change. A price is still missing.' : `Your bill does not change: ${total}.`;
  return `${formatMoney(Math.abs(difference))} a month ${difference > 0 ? 'more' : 'less'}: ${total}.`;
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

function simulationFigures({ product, before, after, difference, isDifferenceKnown, stages, extraCost }) {
  const stopped = stages.filter(({ status }) => STOPPED_STATUSES.includes(status));
  const essential = stopped.filter(({ isEssential }) => isEssential);
  const isUnknown = after.isLowerBound && after.monthly === 0;
  const direction = difference > 0 ? 'more' : 'less';
  const tone = isUnknown ? 'warning' : !isDifferenceKnown || isUnchanged(difference) ? '' : difference > 0 ? 'warning' : 'good';
  const missingText = extraCost.kind === 'unknown' ? 'Extra cost is unknown' : `${product.name} price is missing`;
  const changeText = isUnchanged(difference) ? 'Same as today' : `${formatMoney(Math.abs(difference))} ${direction} than ${formatTotal(before.monthly, before.isLowerBound)}`;
  const yearText = isUnchanged(difference) ? 'No change' : `${formatMoney(Math.abs(after.annual - before.annual))} ${direction}`;
  return html`<dl class="figures is-simulating" id="figures">
    ${kpi({ id: 'figure-month', label: 'You would pay a month', amount: isUnknown ? undefined : after.monthly, text: formatTotal(after.monthly, after.isLowerBound), size: 'large', tone, detail: isDifferenceKnown ? changeText : missingText })}
    ${kpi({ id: 'figure-year', label: 'Over 12 months', amount: isUnknown ? undefined : after.annual, text: formatTotal(after.annual, after.isLowerBound), detail: isDifferenceKnown ? yearText : 'Needs every price' })}
    ${kpi({ id: 'figure-saving', label: 'Work that stops', text: stages.length ? `${stopped.length} of ${stages.length}` : 'None', tone: stopped.length ? 'critical' : 'good', detail: stopped.length ? nameStages(stopped) : 'Everything keeps running' })}
    ${kpi({ id: 'figure-work', label: 'Essential work at risk', text: essential.length ? String(essential.length) : 'None', tone: essential.length ? 'critical' : '', detail: essential.length ? nameStages(essential) : stages.some(({ isEssential }) => isEssential) ? 'Your essential work continues' : 'You marked nothing as essential' })}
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
      ${pull.response === 'switch' ? selectField({ id: 'pull-fallback', field: 'pull-fallback', label: 'Switch to', options: fallbacks.map(({ productId, planId }) => ({ value: productId, label: nameSubscription({ productId, planId }) })), selected: pull.fallbackProductId }) : null}
      ${pull.response === 'pay' ? extraCostFields(pull, simulation, drafts) : null}
    </div>
    <p class="bill-change" id="bill-change">${describeChange(simulation)}</p>
  </div>`;
}

const ESTIMATE_GAPS = { frequency: 'Choose how often', price: 'No price in Agent Lab', context: 'Session too long in Agent Lab' };

function extraCostFields(pull, { extraCost }, drafts) {
  const isLimit = pull.event === 'limit';
  const isEstimated = pull.usesLabEstimate && isLimit;
  return html`${isEstimated
    ? html`<p class="estimate" id="estimate"><span>${extraCost.isCacheLeftOut ? 'Estimated extra, without caching' : 'Estimated extra'}</span><strong>${extraCost.amount === null ? ESTIMATE_GAPS[extraCost.missing] : `${formatEstimate(extraCost.amount)} a month`}</strong></p>`
    : numberField({ id: 'pull-extra', field: 'pull-extra', label: 'Extra cost a month', value: pull.extraCost, limit: 'price', draft: drafts.get('pull-extra'), prefix: '$', placeholder: 'Unknown' })}
    ${isLimit ? switchField({ id: 'pull-estimate', field: 'pull-estimate', label: 'Estimate from Agent Lab', isOn: pull.usesLabEstimate }) : null}`;
}

function simulationNotes({ notes }) {
  return html`<div class="notes" id="simulation-notes"><h2>What we know, and what we do not</h2>
    <dl>${Object.entries(NOTE_LABELS).map(([kind, label]) => {
      const matching = notes.filter((note) => note.kind === kind);
      return matching.length ? html`<div data-kind="${kind}"><dt>${label}</dt>${matching.map(({ text }) => html`<dd>${text}</dd>`)}</div>` : null;
    })}</dl></div>`;
}

function subscriptionModule(state, subscription, drafts, view, isDense) {
  const product = findProduct(subscription.productId);
  const { amount } = calculatePlanPrice(subscription);
  const isPulled = state.pull?.productId === product.id;
  const isOpen = view.openModule === product.id;
  const classes = [isPulled ? 'is-pulled' : '', isPulled && state.pull.event === 'cancelled' ? 'is-cancelled' : '', isDense ? 'is-dense' : ''].filter(Boolean).join(' ');
  return html`<li class="module ${classes}" id="module-${product.id}" data-trace="${product.id}" data-tool="${product.id}">
    ${traceButton(product.id, view, isDense ? findPlan(subscription.planId).name : null)}
    ${priceLabel(product.id, amount)}
    <button type="button" class="icon-button" id="toggle-${product.id}" data-action="toggle-details" data-target="${product.id}" aria-expanded="${isOpen}" aria-label="Price and details for ${product.name}" title="Price and details">${icon('settings')}</button>
    ${!isDense || isOpen ? html`<div class="module-controls">${subscriptionFields(subscription, '')}</div>` : null}
    ${outletButton(product, isPulled)}
    ${isOpen ? subscriptionDetails(product, subscription, drafts, '') : null}
  </li>`;
}

function traceButton(sourceId, view, detail = null) {
  const name = findSourceName(sourceId);
  return html`<button type="button" class="module-name" id="trace-${toKey(sourceId)}" data-action="trace" data-target="${sourceId}" aria-pressed="${view.tracedSource === sourceId}" title="Highlight the work ${name} covers">${sourceMark(sourceId)}<span><strong>${name}</strong>${detail ? html`<span class="module-plan">${detail}</span>` : null}</span></button>`;
}

function priceLabel(sourceId, amount) {
  if (amount === null) return html`<p class="price">${actionButton({ id: `fill-${toKey(sourceId)}`, action: 'fill-price', target: sourceId, label: 'Add price', accessibleName: `Add price for ${findSourceName(sourceId)}`, style: 'link' })}</p>`;
  return html`<p class="price">${formatPrice(amount)}</p>`;
}

function outletButton(product, isPulled) {
  const label = isPulled ? 'Plug in' : 'Pull';
  return html`<button type="button" class="outlet" id="pull-${product.id}" data-action="${isPulled ? 'plug-back' : 'pull'}" data-target="${product.id}" data-tool="${product.id}" aria-label="${label}: ${isPulled ? 'reconnect' : 'simulate losing'} ${product.name}">${icon('plug')}<span>${label}</span><span class="jack" data-outlet="${product.id}" data-tool="${product.id}"></span></button>`;
}

function subscriptionFields({ productId, planId, frequency }, prefix) {
  const product = findProduct(productId);
  return html`${isCustomProduct(productId) ? null : selectField({ id: `${prefix}plan-${productId}`, field: 'plan', target: productId, label: `${product.name} plan`, isLabelHidden: true, selected: planId, options: product.plans.map(({ id, name, monthlyPrice }) => ({ value: id, label: monthlyPrice === null || monthlyPrice === 0 ? name : `${name}, ${formatMoney(monthlyPrice)}` })) })}
    ${selectField({ id: `${prefix}frequency-${productId}`, field: 'frequency', target: productId, label: `How often you use ${product.name}`, isLabelHidden: true, selected: frequency, options: toOptions(FREQUENCIES) })}`;
}

function subscriptionDetails(product, subscription, drafts, prefix) {
  const plan = findPlan(subscription.planId);
  const priceId = `${prefix}price-${product.id}`;
  return html`<div class="module-details" id="${prefix}details-${product.id}">
    ${isCustomProduct(product.id) ? customStageFields(subscription, prefix) : html`<p class="hint">${product.formerNames.length ? `Formerly ${product.formerNames.join(', ')}. ` : ''}Comes with ${product.includes}. ${plan.allowance.statement}. ${sourceLink(product.sourceUrl, 'Official pricing')}</p>`}
    ${numberField({ id: priceId, field: 'price', target: product.id, label: 'What you really pay a month', value: subscription.priceOverride, limit: 'price', draft: drafts.get(priceId), prefix: '$', placeholder: isCustomProduct(product.id) ? 'Unknown' : 'List price', hint: isCustomProduct(product.id) ? 'Enter 0 if it is free.' : 'For tax, discounts or older prices.' })}
    ${selectField({ id: `${prefix}payer-${product.id}`, field: 'payer', target: product.id, label: 'Who pays', options: toOptions(PAYERS), selected: subscription.payer })}
    ${plan.annualPrice !== null && subscription.priceOverride === null ? switchField({ id: `${prefix}annual-${product.id}`, field: 'annual', target: product.id, label: `Billed yearly, ${formatMoney(plan.annualPrice)}`, isOn: subscription.billing === 'annual' }) : null}
    ${actionButton({ id: `${prefix}remove-${product.id}`, action: 'remove', target: product.id, label: `Remove ${product.name}`, style: 'link' })}
  </div>`;
}

function customStageFields({ productId, customStages }, prefix) {
  return html`<fieldset class="option-list" id="${prefix}stages-${productId}"><legend>What do you use it for?</legend>${STAGES.map(({ id, name }) => switchField({ id: `${prefix}custom-stage-${productId}-${id}`, field: 'custom-stage', target: `${productId}:${id}`, label: name, isOn: customStages.includes(id) }))}</fieldset>`;
}

function customToolForm({ customTool }) {
  return html`<div class="custom-tool" id="custom-tool">${textField({ id: 'custom-name', field: 'custom-name', label: 'Add another tool', value: customTool.name, maximumLength: CUSTOM_NAME_LENGTH, placeholder: 'Its name', problem: customTool.problem })}
    ${actionButton({ id: 'add-custom', action: 'add-custom', label: 'Add', accessibleName: 'Add this tool' })}</div>`;
}

function apiModule(entry, drafts, view) {
  const sourceId = createApiSourceId(entry.provider);
  const key = toKey(entry.provider);
  return html`<li class="module is-api" id="module-api-${key}" data-trace="${sourceId}" data-tool="${findToolColor(sourceId)}">
    ${traceButton(sourceId, view)}
    ${apiAmountField(entry, drafts, '')}
    <p class="price is-compact">${entry.amount === null ? 'Add price' : formatMoney(entry.amount)}</p>
    <button type="button" class="icon-button" id="remove-${key}" data-action="remove" data-target="${sourceId}" aria-label="Remove ${findSourceName(sourceId)}" title="Remove">${icon('close')}</button>
    <div class="module-controls">${apiChannelField(entry, '')}</div>
    <span class="outlet is-fixed"><span class="jack" data-outlet="${sourceId}" data-tool="${findToolColor(sourceId)}"></span></span>
  </li>`;
}

function apiAmountField({ provider, amount }, drafts, prefix) {
  const id = `${prefix}amount-${toKey(provider)}`;
  return numberField({ id, field: 'api-amount', target: provider, label: 'Spending a month', value: amount, limit: 'price', draft: drafts.get(id), prefix: '$', suffix: 'a month', placeholder: 'Add', isRow: true });
}

const apiChannelField = ({ provider, channel }, prefix) => selectField({ id: `${prefix}channel-${toKey(provider)}`, field: 'api-channel', target: provider, label: 'Used for', selected: channel, options: toOptions(API_CHANNELS) });

function toolCabinet(view) {
  return html`<ul class="cabinet">${PRODUCTS.map((product) => {
    const entryPrice = Math.min(...product.plans.filter(({ monthlyPrice }) => monthlyPrice > 0).map(({ monthlyPrice }) => monthlyPrice));
    return html`<li><button type="button" class="tool" id="add-${product.id}" data-action="add" data-target="${product.id}" data-tool="${product.id}" data-preview="${product.id}">${sourceMark(product.id)}<span class="tool-text"><strong>${product.name}</strong><span>${product.formerNames.length ? `was ${product.formerNames[0]}` : `from ${formatMoney(entryPrice)}`}</span></span></button></li>`;
  })}</ul>${apiPicker(API_PROVIDERS)}${customToolForm(view)}`;
}

function apiPicker(providers) {
  if (providers.length === 0) return null;
  return html`<div class="api-picker"><p>Add API spending</p><ul>${providers.map(({ name }) => html`<li>${actionButton({ id: `add-api-${toKey(name)}`, action: 'add-api', target: name, label: name === 'Other API' ? 'Other' : name, accessibleName: `${name === 'Other API' ? 'Other' : name}: add API spending`, style: 'chip' })}</li>`)}</ul></div>`;
}

function toolRail(state, view) {
  const added = new Set(state.subscriptions.map(({ productId }) => productId));
  const addedProviders = new Set(state.apiSpending.map(({ provider }) => provider));
  const available = PRODUCTS.filter(({ id }) => !added.has(id));
  return html`<div class="rail" id="rail">${cableLegend()}
    ${available.length ? html`<div class="rail-tools"><p>Add a tool</p><ul>${available.map((product) => html`<li><button type="button" class="chip" id="add-${product.id}" data-action="add" data-target="${product.id}" data-tool="${product.id}" data-preview="${product.id}">${sourceMark(product.id)}${product.name}</button></li>`)}</ul></div>` : null}
    ${apiPicker(API_PROVIDERS.filter(({ name }) => !addedProviders.has(name)))}${customToolForm(view)}</div>`;
}

function sampleInvitation(state) {
  const sample = createSampleState(state);
  return html`<div class="invitation" id="invitation"><div class="invitation-marks">${sample.subscriptions.map(({ productId }) => sourceMark(productId))}${sourceMark(createApiSourceId(sample.apiSpending[0].provider))}</div>
    <p><strong>Just looking?</strong><span>Try a ${formatMoney(calculateStack(sample).monthly)} a month sample.</span></p>
    ${actionButton({ id: 'load-sample', action: 'sample', label: 'Plug in a sample', style: 'primary', iconName: 'plug' })}</div>`;
}

function stageColumn(state, stages, hasSources, isSimulating) {
  const rows = hasSources ? stages : listStageChoices(state);
  const unneeded = hasSources && !isSimulating ? STAGES.filter(({ id }) => state.unneededStages.includes(id)) : [];
  return html`<div class="stages" id="stages"><h2>Work you need</h2>
    ${rows.length ? html`<ol class="stage-list">${rows.map((stage) => stageRow(state, stage, hasSources, isSimulating))}</ol>` : html`<p class="hint">Nothing chosen. Add back the work you use AI for.</p>`}
    ${unneeded.length ? html`<div class="unneeded" id="unneeded"><p>Not needed</p><ul>${unneeded.map(({ id, name }) => html`<li>${actionButton({ id: `need-${id}`, action: 'need', target: id, label: name, accessibleName: `${name}: add it back`, style: 'chip', iconName: 'add' })}</li>`)}</ul></div>` : null}
    ${hasSources ? html`<p class="legend-note" id="essential-legend">${icon('star')}<span>${isSimulating ? 'Essential work cannot wait, so we count it separately.' : 'Star the work that cannot wait. If its tool stops, we warn you separately.'}</span></p>` : html`<p class="legend-note">Untick anything you do not do. It will not count as missing.</p>`}</div>`;
}

const listStageChoices = ({ unneededStages }) => STAGES.map(({ id }) => ({ stageId: id, status: unneededStages.includes(id) ? 'unneeded' : 'idle', sourceId: null }));

function stageRow(state, stage, hasSources, isSimulating) {
  const { id, name, explanation } = STAGES.find((candidate) => candidate.id === stage.stageId);
  return html`<li class="stage" id="stage-${id}" data-stage="${id}" data-status="${stage.status}"${stage.sourceId ? html` data-trace="${stage.sourceId}" data-tool="${findToolColor(stage.sourceId)}"` : null}>
    ${stage.status === 'unneeded' ? null : html`<span class="socket" data-socket="${id}" aria-hidden="true"></span>`}
    <span class="stage-icon">${icon(STOPPED_STATUSES.includes(stage.status) ? 'warning' : id)}</span>
    <h3>${name}</h3>
    ${hasSources ? stageMark(stage, name, isSimulating) : html`<label class="need" id="needed-${id}-label"><input type="checkbox" id="needed-${id}" data-field="needed" data-target="${id}"${stage.status === 'unneeded' ? null : html` checked`}><span class="visually-hidden">I need ${name.toLowerCase()}</span></label>`}
    <div class="stage-body">${isSimulating ? stageResult(stage) : hasSources ? stageSelect(state, stage, name) : html`<p class="hint">${explanation}</p>`}</div>
  </li>`;
}

function stageMark({ stageId, isEssential }, name, isSimulating) {
  if (isSimulating) return isEssential ? html`<span class="essential-mark">${icon('star')}Essential</span>` : null;
  return html`<label class="essential" id="essential-${stageId}-label" title="Essential: this work cannot wait"><input type="checkbox" id="essential-${stageId}" data-field="essential" data-target="${stageId}" aria-describedby="essential-legend"${isEssential ? html` checked` : null}>${icon('star')}<span class="visually-hidden">${name} is essential</span></label>`;
}

const stageResult = ({ status, sourceId, note }) => html`<p class="stage-result"><strong>${STATUS_LABELS[status]}${sourceId ? ` ${status === 'moved' ? 'to' : 'on'} ${findSourceName(sourceId)}` : ''}</strong><span>${note}</span></p>`;

function stageSelect(state, { stageId, sourceId: currentSourceId, status }, name) {
  const sourceIds = [...state.subscriptions.map(({ productId }) => productId), ...state.apiSpending.map(({ provider }) => createApiSourceId(provider))];
  const listOptions = (coverage) => sourceIds.filter((sourceId) => findSourceCoverage(state, sourceId, stageId) === coverage).map((sourceId) => ({ value: sourceId, label: findSourceName(sourceId) }));
  const groups = [{ group: 'Documented', options: listOptions('documented') }, { group: 'Not confirmed', options: listOptions('unconfirmed') }].filter(({ options }) => options.length);
  return html`${selectField({ id: `assign-${stageId}`, field: 'assign', target: stageId, label: `Tool for ${name.toLowerCase()}`, isLabelHidden: true, options: [...groups, { value: 'none', label: 'No tool yet' }, { value: 'unneeded', label: 'I do not need this' }], selected: currentSourceId ?? 'none' })}
    ${status === 'uncertain' ? html`<p class="stage-note">Support is not confirmed by the provider</p>` : null}
    ${status === 'idle' ? actionButton({ id: `skip-${stageId}`, action: 'skip', target: stageId, label: 'I do not need this', accessibleName: `I do not need this: ${name.toLowerCase()}`, style: 'link' }) : null}`;
}

function compactEditors(state, drafts) {
  return html`<section class="editors" id="editors"><h2>Adjust your tools</h2>
    ${state.subscriptions.map((subscription) => {
      const product = findProduct(subscription.productId);
      return html`<details id="editor-${product.id}"><summary>${sourceMark(product.id)}<span>${nameSubscription(subscription)}</span></summary><div class="editor-fields">${subscriptionFields(subscription, 'compact-')}${subscriptionDetails(product, subscription, drafts, 'compact-')}</div></details>`;
    })}
    ${state.apiSpending.map((entry) => {
      const sourceId = createApiSourceId(entry.provider);
      return html`<details id="editor-${toKey(sourceId)}"${entry.amount === null ? html` open` : null}><summary>${sourceMark(sourceId)}<span>${findSourceName(sourceId)}</span></summary><div class="editor-fields">${apiAmountField(entry, drafts, 'compact-')}${apiChannelField(entry, 'compact-')}${actionButton({ id: `compact-remove-${toKey(entry.provider)}`, action: 'remove', target: sourceId, label: `Remove ${findSourceName(sourceId)}`, style: 'link' })}</div></details>`;
    })}</section>`;
}

export function listBoardStages(state, date) {
  return state.pull ? simulatePull(state, state.pull, date).stages : describeStages(state);
}

export function findCostShares(state) {
  const costs = calculateStack(state).lines.filter(({ amount }) => amount > 0);
  const largest = Math.max(COST_SCALE_FLOOR, ...costs.map(({ amount }) => amount));
  return new Map(costs.map(({ id, amount }) => [id, amount / largest]));
}
