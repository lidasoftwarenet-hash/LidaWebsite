import { stackedBar } from './charts.js';
import { kpi } from './controls.js';
import { calculateTokenCost, findModel, MONTHS_PER_YEAR, pricedModels } from './cost-engine.js';
import { html } from './dom.js';
import { formatEstimate, formatMoney, formatNumber } from './format.js';
import { announcedChanges, explanation, labHeader, labNumber, modelButton, presetPicker, priceOrigin, problemMessage } from './lab-parts.js';
import { findActivePreset, TOKEN_PRESETS } from './workloads.js';

const COMPARED_MODEL_COUNT = 8;
const PERCENT = 100;

export function tokenLab({ token }, drafts, view, date) {
  const model = findModel(token.modelId);
  const result = calculateTokenCost({ ...token, date });
  const field = (target, label, limit, details) => labNumber(drafts, 'token', target, label, token[target], limit, details);
  return html`${labHeader('token', 'What does one API request cost?', 'Output tokens usually cost far more than input. See where your request spends its money.')}
  <div class="lab-layout">
    <form class="inputs" id="token-inputs">
      ${modelButton('token', token.modelId)}
      ${presetPicker('token-preset', TOKEN_PRESETS, findActivePreset(TOKEN_PRESETS, token))}
      ${field('inputTokens', 'Input tokens', 'tokens', { unit: 'tokens' })}
      ${field('cachedTokens', 'Cached input tokens', 'tokens', { hasSlider: false })}
      ${field('outputTokens', 'Output tokens', 'tokens', { unit: 'tokens', hint: 'Include thinking tokens.' })}
      ${field('requests', 'Requests a month', 'requests', { unit: 'requests' })}
    </form>
    <div class="output" id="token-output">${result.problem ? problemMessage(result.problem) : tokenResult(token, result, date)}
      ${announcedChanges(model, date)}
      ${explanation('token-explanation', 'Uses list prices, without batch or volume discounts.', [
        { term: 'Each part', text: 'Its token count multiplied by the price per million tokens.' },
        { term: 'Long input', text: 'Higher prices apply when the input passes the limit in the catalog.' },
        { term: 'Cache writes', text: 'Not included here. Agent Lab calculates them.' },
        { term: 'Prices', text: priceOrigin(model) }])}</div>
  </div>`;
}

function tokenResult(token, result, date) {
  const parts = [
    { name: 'Input', tone: 'second', tokens: token.inputTokens - token.cachedTokens, price: result.prices.input, amount: result.parts.input },
    { name: 'Cached input', tone: 'first', tokens: token.cachedTokens, price: result.prices.cached, amount: result.parts.cached },
    { name: 'Output', tone: 'third', tokens: token.outputTokens, price: result.prices.output, amount: result.parts.output },
  ];
  return html`<dl class="figures" id="token-figures">
      ${kpi({ id: 'token-request', label: 'One request', amount: result.perRequest, text: formatEstimate(result.perRequest), size: 'large', detail: 'At list price' })}
      ${kpi({ id: 'token-month', label: 'A month', amount: result.total, text: formatEstimate(result.total), detail: `${formatNumber(token.requests)} requests` })}
      ${kpi({ id: 'token-year', label: 'A year', amount: result.total * MONTHS_PER_YEAR, text: formatEstimate(result.total * MONTHS_PER_YEAR), detail: 'At the same pace' })}</dl>
    <section class="panel" id="token-parts"><h2>${describeBalance(token, result)}</h2>
      <div class="balance"><span>Tokens</span>${stackedBar(parts.map(({ tokens, tone }) => ({ amount: tokens, tone })))}<span>Cost</span>${stackedBar(parts.map(({ amount, tone }) => ({ amount, tone })))}</div>
      <table><caption class="visually-hidden">Cost of one request</caption><thead><tr><th scope="col">Part</th><th scope="col" class="amount">Tokens</th><th scope="col" class="amount">Per million</th><th scope="col" class="amount">Cost</th></tr></thead>
        <tbody>${parts.map(({ name, tone, tokens, price, amount }) => html`<tr><th scope="row"><span class="line-name"><span class="swatch" data-tone="${tone}" aria-hidden="true"></span>${name}</span></th><td class="amount">${formatNumber(tokens)}</td><td class="amount">${price === null ? 'Not listed' : formatMoney(price)}</td><td class="amount">${formatEstimate(amount)}</td></tr>`)}</tbody></table></section>
    ${modelComparison(token, date)}`;
}

function describeBalance({ inputTokens, outputTokens }, { parts, perRequest }) {
  if (perRequest === 0) return 'Tokens and cost';
  const tokenShare = Math.round((outputTokens / (inputTokens + outputTokens)) * PERCENT);
  return `Output is ${tokenShare}% of the tokens and ${Math.round((parts.output / perRequest) * PERCENT)}% of the cost`;
}

function modelComparison(token, date) {
  const { provider } = findModel(token.modelId);
  const compared = pricedModels.filter((model) => model.provider === provider)
    .map((model) => ({ model, total: calculateTokenCost({ ...token, modelId: model.id, date }).total }))
    .filter(({ total }) => total !== null).sort((first, second) => first.total - second.total)
    .filter(({ model }, index) => index < COMPARED_MODEL_COUNT || model.id === token.modelId);
  if (compared.length < 2) return null;
  const largest = Math.max(...compared.map(({ total }) => total));
  return html`<section class="panel" id="token-comparison"><h2>The same work on ${provider} models</h2><p class="hint">Price only. Models differ in quality and may need a different number of tokens.</p>
    <ul class="comparison">${compared.map(({ model, total }) => html`<li><button type="button" id="compare-${model.id.replaceAll(/[^a-z0-9-]/gi, '-')}" data-action="compare-model" data-target="${model.id}"${model.id === token.modelId ? html` aria-current="true"` : null}><span>${model.name}</span><span class="bar-track" aria-hidden="true"><span class="bar" style="width:${largest > 0 ? (total / largest) * PERCENT : 0}%"></span></span><span class="amount">${formatEstimate(total)}<span class="visually-hidden"> a month</span></span></button></li>`)}</ul></section>`;
}
