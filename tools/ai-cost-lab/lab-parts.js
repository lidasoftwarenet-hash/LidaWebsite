import { findAnnouncedChanges, findCacheWriteRule } from './cache-rules.js';
import { numberField, sourceLink } from './controls.js';
import { findModel, pricedModels } from './cost-engine.js';
import { html } from './dom.js';
import { formatDate, formatMoney, formatNumber } from './format.js';
import { icon } from './icons.js';
import { createSlider } from './workloads.js';
import { verified } from '../ai-selector/data.js';

export function labHeader(iconName, title, text) {
  return html`<header class="lab-header"><span class="lab-symbol">${icon(iconName)}</span><div><h1>${title}</h1><p>${text}</p></div></header>`;
}

export function labNumber(drafts, field, target, label, value, limit, { id = `${field}-${target}`, hasSlider = true, unit = '', ...details } = {}) {
  const slider = hasSlider ? createSlider(target, value, `${formatNumber(value)} ${unit}`.trim()) : null;
  return numberField({ id, field, target, label, value, limit, draft: drafts.get(id), slider, isRow: true, ...details });
}

export function presetPicker(field, presets, activePreset) {
  return html`<fieldset class="presets" id="${field}-presets"><legend>Example workload</legend><div>${Object.entries(presets).map(([id, { label }]) => html`<label class="preset" id="${field}-${id}-label"><input type="radio" name="${field}" id="${field}-${id}" value="${id}" data-field="${field}"${id === activePreset ? html` checked` : null}><span>${label}</span></label>`)}</div></fieldset>`;
}

export function modelButton(field, modelId) {
  const model = findModel(modelId);
  return html`<div class="field"><span class="field-label" id="${field}-model-label">Model</span><button type="button" class="model-button" id="${field}-model" data-action="open-models" data-target="${field}" aria-haspopup="dialog" aria-labelledby="${field}-model-label ${field}-model-name"><span id="${field}-model-name"><strong>${model.name}</strong><span>${model.provider}, ${formatRates(model)}</span></span>${icon('choose')}</button></div>`;
}

const formatRates = ({ input, output }) => `${formatMoney(input)} in, ${formatMoney(output)} out`;

export function modelDialog({ field, search }, selectedModelId) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = pricedModels.filter(({ name, provider }) => words.every((word) => `${provider} ${name}`.toLowerCase().includes(word)));
  const providers = [...new Set(matches.map(({ provider }) => provider))];
  return html`<dialog class="model-dialog" id="model-dialog" aria-labelledby="model-dialog-title"><div class="dialog-content">
    <header><h2 id="model-dialog-title">Choose a model</h2><button type="button" class="icon-button" id="close-models" data-action="close-models" aria-label="Close">${icon('close')}</button></header>
    <div class="search">${icon('search')}<input type="text" id="model-search" data-search value="${search}" placeholder="Search by model or provider" aria-label="Search models" autocomplete="off"></div>
    <p class="hint" role="status">${matches.length} ${matches.length === 1 ? 'model' : 'models'}. Prices are per million tokens.</p>
    <div class="model-list" id="model-list" tabindex="0" role="region" aria-label="Models">${providers.map((provider) => html`<section><h3>${provider}</h3><ul>${matches.filter((model) => model.provider === provider).map((model) => html`<li><button type="button" id="choose-${model.id.replaceAll(/[^a-z0-9-]/gi, '-')}" data-action="choose-model" data-target="${model.id}"${model.id === selectedModelId ? html` aria-current="true"` : null}><span>${model.name}</span><span class="rate">${formatMoney(model.input)}<span> in</span></span><span class="rate">${formatMoney(model.output)}<span> out</span></span></button></li>`)}</ul></section>`)}</div>
  </div></dialog>`;
}

export const problemMessage = (problem) => html`<div class="unavailable"><h2>No price for this combination</h2><p>${problem}</p></div>`;

export function announcedChanges(model, date) {
  return findAnnouncedChanges(model, date).map(({ from, description }) => html`<p class="announced"><strong>Changes on ${formatDate(from)}:</strong> ${description}. This result uses today's price.</p>`);
}

export function explanation(id, summary, entries) {
  return html`<section class="explanation" id="${id}"><p>${summary}</p><details id="${id}-details"><summary>How we calculate this</summary><dl>${entries.filter(({ text }) => text).map(({ term, text }) => html`<div><dt>${term}</dt><dd>${text}</dd></div>`)}</dl></details></section>`;
}

export function priceOrigin(model) {
  return html`${model.name} prices come from the AI Model Selector catalog, checked ${formatDate(verified)}.${model.sources?.[0] ? html` ${sourceLink(model.sources[0], 'Official pricing')}` : null}`;
}

export function cacheOrigin(model, date) {
  const rule = findCacheWriteRule(model, date);
  return rule ? html`Writing to the cache costs ${rule.multiplier} times the input price and lasts ${rule.lifetime}. ${sourceLink(rule.sourceUrl, 'Official cache pricing')}` : null;
}
