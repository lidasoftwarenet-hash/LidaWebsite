import { stackedBar } from './charts.js';
import { actionButton, kpi } from './controls.js';
import { isCachingSupported } from './cache-rules.js';
import { availableModels, estimateTokenCost, findModel, MONTHS_PER_YEAR } from './cost-engine.js';
import { html } from './dom.js';
import { formatEstimate, formatMoney, formatNumber } from './format.js';
import { icon } from './icons.js';
import { announcedChanges, contextNotice, explanation, labHeader, labNumber, missingCacheNotice, missingPriceNotice, modelButton, presetPicker, priceEditor, priceOrigin, resultNotice, toIdentifier, tokenCounts, unsupportedCacheHint } from './lab-parts.js';
import { findActivePreset, TOKEN_PRESETS } from './workloads.js';

const COMPARED_MODEL_COUNT = 8;
const PERCENT = 100;

export function tokenLab({ token, customPrices, comparedModelIds }, drafts, view, date) {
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
      ${isSupported ? html`${field('cachedTokens', 'Read from cache', 'tokens', { hasSlider: false })}${field('writtenTokens', 'Written to cache', 'tokens', { hasSlider: false, hint: 'Both are part of the input tokens.' })}` : unsupportedCacheHint('token-cache-hint', model, date, token.cachedTokens + token.writtenTokens > 0 ? `Your ${formatNumber(token.cachedTokens + token.writtenTokens)} cached tokens count as normal input here.` : null)}
      ${field('outputTokens', 'Output tokens', 'tokens', { unit: 'tokens' })}
      ${field('reasoningTokens', 'Thinking tokens', 'tokens', { hasSlider: false, hint: 'Charged at the output price.' })}
      ${field('requests', 'Requests a month', 'requests', { unit: 'requests' })}
      ${priceEditor('token', model, drafts, { customPrices, date, priceNames: isSupported ? ['input', 'cached', 'write', 'output'] : ['input', 'output'] })}
    </form>
    <div class="output" id="token-output">${tokenNotice(model, estimate.problem, date)}${estimate.result.problem ? null : tokenResult(token, estimate, customPrices)}
      ${estimate.problem?.kind === 'price' ? tokenCounts('token-counts', [{ name: 'Input in one request', tone: 'second', tokens: token.inputTokens }, { name: 'Output in one request', tone: 'third', tokens: token.outputTokens + token.reasoningTokens }]) : null}
      ${modelComparison(token, comparedModelIds, date, customPrices)}
      ${announcedChanges(model, date)}
      ${explanation('token-explanation', customPrices[model.id] ? 'Uses the prices you entered. Empty fields use list prices.' : 'Uses list prices, without batch or volume discounts.', [
        { term: 'Each part', text: 'Its token count multiplied by the price per million tokens.' },
        { term: 'Long input', text: 'Higher prices apply when the input passes the limit in the catalog.' },
        { term: 'Cache writes', text: 'Charged at the cache write price, which is higher than the input price for some providers. Cache storage fees are not included.' },
        { term: 'Prices', text: priceOrigin(model, customPrices) }])}</div>
  </div>`;
}

function tokenNotice(model, problem, date) {
  if (!problem) return null;
  if (problem.kind === 'context') return contextNotice('token', problem, 'This request cannot run on this model, so it has no cost.');
  if (problem.kind === 'price') return missingPriceNotice('token', { ...problem, modelId: model.id });
  if (problem.kind === 'cachePrice') return missingCacheNotice('token', { ...problem, modelId: model.id }, date);
  return resultNotice({ id: 'token-gap', title: 'These results leave caching out', text: 'Cached tokens are part of the input, so they cannot exceed it.',
    actions: actionButton({ id: 'token-without-cache', action: 'without-cache', target: 'token', label: 'Calculate without caching' }) });
}

function tokenResult(token, { result, usesCache, problem }, customPrices) {
  const cachedTokens = usesCache ? token.cachedTokens : 0;
  const writtenTokens = usesCache ? token.writtenTokens : 0;
  const parts = [
    { name: 'Input', tone: 'second', tokens: token.inputTokens - cachedTokens - writtenTokens, price: result.prices.input, amount: result.parts.input },
    { name: 'Cached input', tone: 'first', tokens: cachedTokens, price: result.prices.cached, amount: problem ? null : result.parts.cached },
    ...(writtenTokens > 0 ? [{ name: 'Cache writes', tone: 'none', tokens: writtenTokens, price: result.prices.write, amount: result.parts.written }] : []),
    { name: 'Output', tone: 'third', tokens: token.outputTokens, price: result.prices.output, amount: result.parts.output },
    ...(token.reasoningTokens > 0 ? [{ name: 'Thinking', tone: 'third', tokens: token.reasoningTokens, price: result.prices.output, amount: result.parts.reasoning }] : []),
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

function describeBalance({ inputTokens, outputTokens, reasoningTokens }, { parts, perRequest }) {
  if (perRequest === 0) return 'Tokens and cost';
  const allOutputTokens = outputTokens + reasoningTokens;
  const tokenShare = Math.round((allOutputTokens / (inputTokens + allOutputTokens)) * PERCENT);
  return `Output is ${tokenShare}% of the tokens and ${Math.round(((parts.output + parts.reasoning) / perRequest) * PERCENT)}% of the cost`;
}

function modelComparison(token, comparedModelIds, date, customPrices) {
  const { provider } = findModel(token.modelId);
  const isChosen = comparedModelIds.length > 0;
  const wantsCache = token.cachedTokens + token.writtenTokens > 0;
  const chosenModels = [...new Set([token.modelId, ...comparedModelIds])].map(findModel);
  const estimates = (isChosen ? chosenModels : availableModels.filter((model) => model.provider === provider))
    .map((model) => ({ model, estimate: estimateTokenCost({ ...token, modelId: model.id }, date, customPrices) }))
    .map(({ model, estimate }) => ({ model, total: estimate.result.total, problem: estimate.result.problem, isWithoutCache: wantsCache && !estimate.usesCache }));
  const priced = estimates.filter(({ total }) => total !== null).sort((first, second) => first.total - second.total)
    .filter(({ model }, index) => isChosen || index < COMPARED_MODEL_COUNT || model.id === token.modelId);
  const unpriced = isChosen ? estimates.filter(({ total }) => total === null) : [];
  const largest = Math.max(0, ...priced.map(({ total }) => total));
  const row = ({ model, total, problem, isWithoutCache }) => html`<li class="${isChosen ? 'is-chosen' : ''}"><button type="button" id="compare-${toIdentifier(model.id)}" data-action="compare-model" data-target="${model.id}"${model.id === token.modelId ? html` aria-current="true"` : null}><span>${model.name}${isWithoutCache && total !== null ? html`<span class="hint comparison-note"> without caching</span>` : null}</span><span class="bar-track" aria-hidden="true"><span class="bar" style="width:${largest > 0 && total !== null ? (total / largest) * PERCENT : 0}%"></span></span><span class="amount">${total === null ? (problem.kind === 'context' ? 'Too long' : 'No price') : html`${formatEstimate(total)}<span class="visually-hidden"> a month</span>`}</span></button>${isChosen && model.id !== token.modelId ? html`<button type="button" class="icon-button" id="uncompare-${toIdentifier(model.id)}" data-action="uncompare-model" data-target="${model.id}" aria-label="Remove ${model.name} from the comparison" title="Remove">${icon('close')}</button>` : null}</li>`;
  return html`<section class="panel" id="token-comparison"><div class="panel-header"><h2>${isChosen ? 'The same work, side by side' : `The same work on ${provider} models`}</h2>${actionButton({ id: 'compare-model', action: 'open-models', target: 'compare', label: isChosen ? 'Add a model' : 'Compare other models', iconName: 'add' })}</div>
    <p class="hint">A month, price only. Models differ in quality and may need a different number of tokens.</p>
    <ul class="comparison">${[...priced, ...unpriced].map(row)}</ul></section>`;
}
