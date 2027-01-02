import { stackedBar } from './charts.js';
import { actionButton, kpi } from './controls.js';
import { isCachingSupported } from './cache-rules.js';
import { availableModels, estimateTokenCost, findModel, MONTHS_PER_YEAR } from './cost-engine.js';
import { html } from './dom.js';
import { formatEstimate, formatMoney, formatNumber } from './format.js';
import { announcedChanges, contextNotice, explanation, labHeader, labNumber, missingCacheNotice, missingPriceNotice, modelButton, presetPicker, priceEditor, priceOrigin, resultNotice, tokenCounts, unsupportedCacheHint } from './lab-parts.js';
import { findActivePreset, TOKEN_PRESETS } from './workloads.js';

const COMPARED_MODEL_COUNT = 8;
const PERCENT = 100;

export function tokenLab({ token, customPrices }, drafts, view, date) {
  const model = findModel(token.modelId);
  const estimate = estimateTokenCost(token, date, customPrices);
  const isSupported = isCachingSupported(model, date);
  const field = (target, label, limit, details) => labNumber(drafts, 'token', target, label, token[target], limit, details);
  return html`${labHeader('token', 'What does one API request cost?', 'Output tokens usually cost far more than input. See where your request spends its money.')}
  <div class="lab-layout">
    <form class="inputs" id="token-inputs">
      ${modelButton('token', token.modelId, customPrices, date)}
      ${presetPicker('token-preset', TOKEN_PRESETS, findActivePreset(TOKEN_PRESETS, token))}
      ${field('inputTokens', 'Input tokens', 'tokens', { unit: 'tokens' })}
      ${isSupported ? field('cachedTokens', 'Cached input tokens', 'tokens', { hasSlider: false }) : unsupportedCacheHint('token-cache-hint', model, date, token.cachedTokens > 0 ? `Your ${formatNumber(token.cachedTokens)} cached tokens count as normal input here.` : null)}
      ${field('outputTokens', 'Output tokens', 'tokens', { unit: 'tokens', hint: 'Include thinking tokens.' })}
      ${field('requests', 'Requests a month', 'requests', { unit: 'requests' })}
      ${priceEditor('token', model, drafts, { customPrices, date, priceNames: isSupported ? ['input', 'cached', 'output'] : ['input', 'output'] })}
    </form>
    <div class="output" id="token-output">${tokenNotice(model, estimate.problem, date)}${estimate.result.problem ? null : tokenResult(token, estimate, customPrices)}
      ${estimate.problem?.kind === 'price' ? tokenCounts('token-counts', [{ name: 'Input in one request', tone: 'second', tokens: token.inputTokens }, { name: 'Output in one request', tone: 'third', tokens: token.outputTokens }]) : null}
      ${modelComparison(token, date, customPrices)}
      ${announcedChanges(model, date)}
      ${explanation('token-explanation', customPrices[model.id] ? 'Uses the prices you entered. Empty fields use list prices.' : 'Uses list prices, without batch or volume discounts.', [
        { term: 'Each part', text: 'Its token count multiplied by the price per million tokens.' },
        { term: 'Long input', text: 'Higher prices apply when the input passes the limit in the catalog.' },
        { term: 'Cache writes', text: 'Not included here. Agent Lab calculates them.' },
        { term: 'Prices', text: priceOrigin(model, customPrices) }])}</div>
  </div>`;
}

function tokenNotice(model, problem, date) {
  if (!problem) return null;
  if (problem.kind === 'context') return contextNotice('token', problem, 'This request cannot run on this model, so it has no cost.');
  if (problem.kind === 'price') return missingPriceNotice('token', model, problem);
  if (problem.kind === 'cachePrice') return missingCacheNotice('token', model, problem, date);
  return resultNotice({ id: 'token-gap', title: 'These results leave caching out', text: 'Cached tokens are part of the input, so they cannot exceed it.',
    actions: actionButton({ id: 'token-without-cache', action: 'without-cache', target: 'token', label: 'Calculate without caching' }) });
}

function tokenResult(token, { result, usesCache, problem }, customPrices) {
  const cachedTokens = usesCache ? token.cachedTokens : 0;
  const parts = [
    { name: 'Input', tone: 'second', tokens: token.inputTokens - cachedTokens, price: result.prices.input, amount: result.parts.input },
    { name: 'Cached input', tone: 'first', tokens: cachedTokens, price: result.prices.cached, amount: problem ? null : result.parts.cached },
    { name: 'Output', tone: 'third', tokens: token.outputTokens, price: result.prices.output, amount: result.parts.output },
  ];
  return html`<dl class="figures" id="token-figures">
      ${kpi({ id: 'token-request', label: 'One request', amount: result.perRequest, text: formatEstimate(result.perRequest), size: 'large', detail: problem ? 'Without caching' : customPrices[token.modelId] ? 'At your prices' : 'At list price' })}
      ${kpi({ id: 'token-month', label: 'A month', amount: result.total, text: formatEstimate(result.total), detail: `${formatNumber(token.requests)} requests` })}
      ${kpi({ id: 'token-year', label: 'A year', amount: result.total * MONTHS_PER_YEAR, text: formatEstimate(result.total * MONTHS_PER_YEAR), detail: 'At the same pace' })}</dl>
    <section class="panel" id="token-parts"><h2>${describeBalance(token, result)}</h2>
      <div class="balance"><span>Tokens</span>${stackedBar(parts.map(({ tokens, tone }) => ({ amount: tokens, tone })))}<span>Cost</span>${stackedBar(parts.map(({ amount, tone }) => ({ amount, tone })))}</div>
      <table><caption class="visually-hidden">Cost of one request</caption><thead><tr><th scope="col">Part</th><th scope="col" class="amount">Tokens</th><th scope="col" class="amount">Per million</th><th scope="col" class="amount">Cost</th></tr></thead>
        <tbody>${parts.map(({ name, tone, tokens, price, amount }) => html`<tr><th scope="row"><span class="line-name"><span class="swatch" data-tone="${tone}" aria-hidden="true"></span>${name}</span></th><td class="amount">${amount === null ? 'In input' : formatNumber(tokens)}</td><td class="amount">${price === null ? 'Not listed' : formatMoney(price)}</td><td class="amount">${amount === null ? 'Unknown' : formatEstimate(amount)}</td></tr>`)}</tbody></table></section>`;
}

function describeBalance({ inputTokens, outputTokens }, { parts, perRequest }) {
  if (perRequest === 0) return 'Tokens and cost';
  const tokenShare = Math.round((outputTokens / (inputTokens + outputTokens)) * PERCENT);
  return `Output is ${tokenShare}% of the tokens and ${Math.round((parts.output / perRequest) * PERCENT)}% of the cost`;
}

function modelComparison(token, date, customPrices) {
  const { provider } = findModel(token.modelId);
  const compared = availableModels.filter((model) => model.provider === provider)
    .map((model) => ({ model, estimate: estimateTokenCost({ ...token, modelId: model.id }, date, customPrices) }))
    .map(({ model, estimate }) => ({ model, total: estimate.result.total, isWithoutCache: token.cachedTokens > 0 && !estimate.usesCache }))
    .filter(({ total }) => total !== null).sort((first, second) => first.total - second.total)
    .filter(({ model }, index) => index < COMPARED_MODEL_COUNT || model.id === token.modelId);
  if (!compared.some(({ model }) => model.id !== token.modelId)) return null;
  const largest = Math.max(...compared.map(({ total }) => total));
  return html`<section class="panel" id="token-comparison"><h2>The same work on ${provider} models</h2><p class="hint">Price only. Models differ in quality and may need a different number of tokens.</p>
    <ul class="comparison">${compared.map(({ model, total, isWithoutCache }) => html`<li><button type="button" id="compare-${model.id.replaceAll(/[^a-z0-9-]/gi, '-')}" data-action="compare-model" data-target="${model.id}"${model.id === token.modelId ? html` aria-current="true"` : null}><span>${model.name}${isWithoutCache ? html`<span class="hint comparison-note"> without caching</span>` : null}</span><span class="bar-track" aria-hidden="true"><span class="bar" style="width:${largest > 0 ? (total / largest) * PERCENT : 0}%"></span></span><span class="amount">${formatEstimate(total)}<span class="visually-hidden"> a month</span></span></button></li>`)}</ul></section>`;
}
