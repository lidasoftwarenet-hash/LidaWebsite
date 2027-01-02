import { CACHE_RULES_VERIFIED, findAnnouncedChanges, findCachePolicy } from './cache-rules.js';
import { actionButton, numberField, sourceLink } from './controls.js';
import { availableModels, findModel, findPrices } from './cost-engine.js';
import { html } from './dom.js';
import { formatDate, formatFieldValue, formatList, formatMoney, formatNumber } from './format.js';
import { icon } from './icons.js';
import { PRODUCTS } from './plans.js';
import { createSlider } from './workloads.js';
import { verified } from '../ai-selector/data.js';

const SAME_AS_INPUT = 1;
const PRICE_FIELDS = {
  input: { label: 'Input', description: 'input price' },
  cached: { label: 'Cached input', description: 'cached input price' },
  write: { label: 'Cache write', description: 'cache write price' },
  output: { label: 'Output', description: 'output price' },
};
export const toIdentifier = (modelId) => modelId.replaceAll(/[^a-z0-9-]/gi, '-');

export function labHeader(iconName, title, text) {
  return html`<header class="lab-header"><span class="lab-symbol">${icon(iconName)}</span><div><h1>${title}</h1><p>${text}</p></div></header>`;
}

export function labNumber(drafts, field, target, label, value, limit, { id = `${field}-${target}`, hasSlider = true, unit = '', ...details } = {}) {
  const slider = hasSlider ? createSlider(target, value, `${formatNumber(value)} ${unit}`.trim()) : null;
  return numberField({ id, field, target, label, value, limit, draft: drafts.get(id), slider, isRow: true, ...details });
}

export function emptyStack(id, title) {
  return html`<section class="empty-state" id="${id}-empty"><h2>${title}</h2><p>Add your tools, or load the sample stack, then come back.</p><div class="button-row">${actionButton({ id: `${id}-sample`, action: 'sample', label: 'Load the sample', style: 'primary' })}${actionButton({ id: `${id}-go-simple`, action: 'go-simple', label: 'Add my tools' })}</div></section>`;
}

export function presetPicker(field, presets, activePreset) {
  return html`<fieldset class="presets" id="${field}-presets"><legend>Example workload</legend><div>${Object.entries(presets).map(([id, { label }]) => html`<label class="preset" id="${field}-${id}-label"><input type="radio" name="${field}" id="${field}-${id}" value="${id}" data-field="${field}"${id === activePreset ? html` checked` : null}><span>${label}</span></label>`)}</div></fieldset>`;
}

export function optionalModel({ field, label, modelId, emptyLabel, customPrices, date }) {
  if (modelId) return html`<div class="optional-model" id="${field}-optional">${modelButton(field, modelId, customPrices, date, label)}${actionButton({ id: `${field}-clear-model`, action: 'clear-model', target: field, label: `Back to "${emptyLabel.toLowerCase()}"`, accessibleName: `${label}: back to "${emptyLabel.toLowerCase()}"`, style: 'link' })}</div>`;
  return html`<div class="field"><span class="field-label" id="${field}-model-label">${label}</span><button type="button" class="model-button" id="${field}-model" data-action="open-models" data-target="${field}" aria-haspopup="dialog" aria-labelledby="${field}-model-label ${field}-model-name"><span id="${field}-model-name"><strong>${emptyLabel}</strong></span>${icon('choose')}</button></div>`;
}

export function modelButton(field, modelId, customPrices, date, label = 'Model') {
  const model = findModel(modelId);
  const prices = findPrices(model, { customPrices, date });
  return html`<div class="field"><span class="field-label" id="${field}-model-label">${label}</span><button type="button" class="model-button" id="${field}-model" data-action="open-models" data-target="${field}" aria-haspopup="dialog" aria-labelledby="${field}-model-label ${field}-model-name"><span id="${field}-model-name"><strong>${model.name}</strong><span>${model.provider}, ${formatRates(prices)}${customPrices[modelId] ? ', your prices' : ''}</span></span>${icon('choose')}</button></div>`;
}

const formatRates = ({ input, output }) => (input === null || output === null ? 'price not listed' : `${formatMoney(input)} in, ${formatMoney(output)} out`);
const formatRate = (rate, direction) => (rate === null ? 'No price' : html`${formatMoney(rate)}<span> ${direction}</span>`);

function pickerDialog({ title, search, placeholder, searchLabel, summary, listLabel, groups }) {
  return html`<dialog class="model-dialog" id="model-dialog" aria-labelledby="model-dialog-title"><div class="dialog-content">
    <header><h2 id="model-dialog-title">${title}</h2><button type="button" class="icon-button" id="close-models" data-action="close-models" aria-label="Close">${icon('close')}</button></header>
    <div class="search">${icon('search')}<input type="text" id="model-search" data-search value="${search}" placeholder="${placeholder}" aria-label="${searchLabel}" autocomplete="off"></div>
    <p class="hint" role="status">${summary}</p>
    <div class="model-list" id="model-list" tabindex="0" role="region" aria-label="${listLabel}">${groups.map(({ name, choices }) => html`<section><h3>${name}</h3><ul>${choices.map((choice) => html`<li><button type="button" id="choose-${toIdentifier(choice.id)}" data-action="choose-model" data-target="${choice.id}"${choice.isSelected ? html` aria-current="true"` : null}><span>${choice.name}</span>${choice.rates.map((rate) => html`<span class="rate">${rate}</span>`)}</button></li>`)}</ul></section>`)}</div>
  </div></dialog>`;
}

const createSearch = (search) => {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return (text) => words.every((word) => text.toLowerCase().includes(word));
};

export function modelDialog({ search }, selectedModelId) {
  const matchesSearch = createSearch(search);
  const matches = availableModels.filter(({ name, provider }) => matchesSearch(`${provider} ${name}`));
  return pickerDialog({
    title: 'Choose a model', search, placeholder: 'Search by model or provider', searchLabel: 'Search models', listLabel: 'Models',
    summary: `${matches.length} ${matches.length === 1 ? 'model' : 'models'}. Prices are per million tokens.`,
    groups: [...new Set(matches.map(({ provider }) => provider))].map((provider) => ({
      name: provider,
      choices: matches.filter((model) => model.provider === provider).map(({ id, name, input, output }) => ({
        id, name, isSelected: id === selectedModelId, rates: [formatRate(input, 'in'), output === null ? null : formatRate(output, 'out')],
      })),
    })),
  });
}

export function planDialog({ search }, selectedPlanId) {
  const matchesSearch = createSearch(search);
  const groups = PRODUCTS.map((product) => ({
    name: product.name,
    choices: product.plans.filter(({ name, monthlyPrice }) => monthlyPrice > 0 && matchesSearch(`${product.name} ${name}`)).map(({ id, name, monthlyPrice, annualPrice }) => ({
      id, name: `${product.name} ${name}`, isSelected: id === selectedPlanId,
      rates: [html`${formatMoney(monthlyPrice)}<span> a month</span>`, annualPrice === null ? null : html`${formatMoney(annualPrice)}<span> a year</span>`],
    })),
  })).filter(({ choices }) => choices.length > 0);
  const count = groups.reduce((total, { choices }) => total + choices.length, 0);
  return pickerDialog({
    title: 'Choose a plan', search, placeholder: 'Search by tool or plan', searchLabel: 'Search plans', listLabel: 'Plans',
    summary: `${count} paid ${count === 1 ? 'plan' : 'plans'}, at list prices.`, groups,
  });
}

export function planButton(plan) {
  const product = PRODUCTS.find(({ plans }) => plans.includes(plan));
  return html`<div class="field"><span class="field-label" id="plan-model-label">Plan</span><button type="button" class="model-button" id="plan-model" data-action="open-models" data-target="plan" aria-haspopup="dialog" aria-labelledby="plan-model-label plan-model-name"><span id="plan-model-name"><strong>${product.name} ${plan.name}</strong><span>${formatMoney(plan.monthlyPrice)} a month</span></span>${icon('choose')}</button></div>`;
}

export function resultNotice({ id, title, text, actions }) {
  return html`<section class="gap-notice" id="${id}" aria-labelledby="${id}-title"><div><h2 id="${id}-title">${title}</h2><p>${text}</p></div>${actions ? html`<div class="button-row">${actions}</div>` : null}</section>`;
}

const describeMissing = (missing) => formatList(missing.map((priceName) => PRICE_FIELDS[priceName].description));
const enterPricesButton = (field) => actionButton({ id: `${field}-enter-prices`, action: 'enter-prices', target: field, label: 'Enter the price', style: 'quiet' });

export function missingPriceNotice(field, problem) {
  const model = findModel(problem.modelId);
  return resultNotice({ id: `${field}-gap`, title: `${model.name} has no list price`, text: `Enter the ${describeMissing(problem.missing)} you pay to see a cost. We do not guess prices.`, actions: enterPricesButton(field) });
}

export function missingCacheNotice(field, problem, date) {
  const model = findModel(problem.modelId);
  const { note, sourceUrl } = findCachePolicy(model, date);
  return resultNotice({
    id: `${field}-gap`, title: 'These results leave caching out',
    text: html`${note ?? `The cache prices of ${model.name} are incomplete.`} Missing: ${describeMissing(problem.missing)}. ${sourceUrl ? sourceLink(sourceUrl, 'Official caching page') : null}`,
    actions: html`${actionButton({ id: `${field}-without-cache`, action: 'without-cache', target: field, label: 'Calculate without caching', style: 'quiet' })}${enterPricesButton(field)}`,
  });
}

export function contextNotice(field, problem, text) {
  return resultNotice({ id: `${field}-limit`, title: problem.message, text, actions: actionButton({ id: `${field}-other-model`, action: 'open-models', target: field, label: 'Choose another model', style: 'quiet' }) });
}

export function unsupportedCacheHint(id, model, date, keptText) {
  const { note, sourceUrl } = findCachePolicy(model, date);
  return html`<p class="hint" id="${id}">${note} All input costs the full price. ${keptText} ${sourceUrl ? sourceLink(sourceUrl) : null}</p>`;
}

export function priceEditor(field, model, drafts, { customPrices, date, priceNames }) {
  const listPrices = findPrices(model, { date });
  const entered = customPrices[model.id] ?? {};
  return html`<details id="${field}-prices"><summary>${customPrices[model.id] ? 'Your own prices are in use' : 'Use your own prices'}</summary><div class="details-body">
    <p class="hint">Dollars per million tokens, for ${model.name} only. They replace the list price at every request size. Empty fields keep it.</p>
    ${priceNames.map((priceName) => {
      const id = `${field}-price-${priceName}-${toIdentifier(model.id)}`;
      const listPrice = listPrices[priceName];
      return numberField({ id, field: `${field}-price`, target: priceName, label: PRICE_FIELDS[priceName].label, value: entered[priceName] ?? null, limit: 'price', draft: drafts.get(id), prefix: '$', placeholder: listPrice === null ? 'Not listed' : formatFieldValue(listPrice), isRow: true });
    })}
    ${customPrices[model.id] ? actionButton({ id: `${field}-reset-prices`, action: 'reset-prices', target: field, label: 'Back to list prices', style: 'link' }) : null}
  </div></details>`;
}

export function tokenCounts(id, entries) {
  return html`<section class="panel" id="${id}"><h2>What we can count without a price</h2><ul class="part-list">${entries.map(({ name, tone, tokens }) => html`<li><span class="swatch" data-tone="${tone}" aria-hidden="true"></span><span>${name}</span><span class="hint">${formatNumber(tokens)} tokens</span><span class="amount">No price</span></li>`)}</ul></section>`;
}

export function announcedChanges(model, date) {
  return findAnnouncedChanges(model, date).map(({ from, description }) => html`<p class="announced"><strong>Changes on ${formatDate(from)}:</strong> ${description}. This result uses today's price.</p>`);
}

export function explanation(id, summary, entries) {
  return html`<section class="explanation" id="${id}"><p>${summary}</p><details id="${id}-details"><summary>How we calculate this</summary><dl>${entries.filter(({ text }) => text).map(({ term, text }) => html`<div><dt>${term}</dt><dd>${text}</dd></div>`)}</dl></details></section>`;
}

export function priceOrigin(model, customPrices) {
  return html`${customPrices[model.id] ? 'The prices you entered replace the list prices. ' : null}${model.name} prices come from the AI Model Selector catalog, checked ${formatDate(verified)}.${model.sources?.[0] ? html` ${sourceLink(model.sources[0], 'Official pricing')}` : null}`;
}

export function cacheOrigin(model, date) {
  const { status, writeMultiplier, lifetime, sourceUrl, note } = findCachePolicy(model, date);
  const source = sourceUrl ? html` ${sourceLink(sourceUrl, 'Official caching page')}, checked ${formatDate(CACHE_RULES_VERIFIED)}.` : null;
  if (status !== 'documented') return html`${note}${source}`;
  const writeText = writeMultiplier === SAME_AS_INPUT ? 'New tokens cost the normal input price, with nothing extra for caching them.' : `Writing to the cache costs ${writeMultiplier} times the input price.`;
  return html`${writeText}${lifetime ? ` The cache lasts ${lifetime}.` : null}${source}`;
}
