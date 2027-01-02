import { columnChart, lineChart, stackedBar } from './charts.js';
import { kpi, segmentedControl, switchField } from './controls.js';
import { isCachingSupported } from './cache-rules.js';
import { estimateAgentRun, findModel, findPrices, MONTHS_PER_YEAR } from './cost-engine.js';
import { html } from './dom.js';
import { formatEstimate, formatNumber } from './format.js';
import { announcedChanges, cacheOrigin, contextNotice, explanation, labHeader, labNumber, missingCacheNotice, missingPriceNotice, modelButton, optionalModel, presetPicker, priceEditor, priceOrigin, tokenCounts, unsupportedCacheHint } from './lab-parts.js';
import { findActivePreset, SESSION_PRESETS } from './workloads.js';

const PERCENT = 100;
const PARTS = {
  read: { name: 'Cached input', tone: 'first' },
  written: { name: 'Cache writes', tone: 'second' },
  fresh: { name: 'Input without cache', tone: 'second' },
  output: { name: 'Output', tone: 'third' },
};

export function agentLab({ session, customPrices, workingDays }, drafts, view, date) {
  const model = findModel(session.modelId);
  const estimate = estimateAgentRun(session, date, customPrices);
  const isCached = session.isCached && isCachingSupported(model, date);
  return html`${labHeader('agent', 'What does one agent session cost?', 'This simulation sends the whole conversation again on every call. Watch how that adds up.')}
  <div class="lab-layout">
    ${agentInputs(session, model, drafts, { customPrices, date, isCached, workingDays })}
    <div class="output" id="agent-output">${agentNotices(session, estimate, date)}${estimate.run.cost === null ? countedTokens(estimate) : agentResult({ session, model, estimate, customPrices, date, workingDays }, view)}
      ${announcedChanges(model, date)}
      ${explanation('agent-explanation', `Assumes every call adds the same number of tokens, at ${customPrices[model.id] ? 'the prices you entered' : 'list prices'}. Real sessions vary.`, [
        { term: 'Each call', text: 'We assume it sends the conversation so far again, plus its own output. Thinking tokens count as output.' },
        { term: 'Shortening', text: 'Many agents summarize a long conversation. Set a size under More settings, and the conversation restarts at its first size when it gets there. The cost of the summary itself is not included.' },
        { term: 'Caching', text: estimate.usesCache ? html`The part already sent is charged at the lower cached price. ${cacheOrigin(model, date)}` : html`Not included, so every call pays the full input price. ${cacheOrigin(model, date)}` },
        { term: 'Examples', text: 'The example workloads are made up. Replace them with your own numbers.' },
        { term: 'Prices', text: priceOrigin(model, customPrices) }])}</div>
  </div>`;
}

function agentNotices({ modelId }, { run, cacheProblem, contextProblem, callLimit, subagentProblem }, date) {
  const findField = (problem) => (problem.modelId === modelId ? 'session' : 'subagent');
  const missingPrice = run.problem?.kind === 'price' ? run.problem : subagentProblem?.kind === 'price' ? subagentProblem : null;
  return html`${contextProblem ? contextNotice(findField(contextProblem), contextProblem, callLimit === 0 ? 'Even the first call does not fit. Use fewer tokens or a model with a higher limit.' : `The results below stop at call ${formatNumber(callLimit)}, the last one that fits.`) : null}
    ${cacheProblem ? missingCacheNotice(findField(cacheProblem), cacheProblem, date) : null}
    ${missingPrice ? missingPriceNotice(findField(missingPrice), missingPrice) : null}`;
}

function countedTokens({ run, withoutCache }) {
  const { tokens } = withoutCache.main;
  return run.problem.kind === 'price' && tokens ? tokenCounts('agent-tokens', [
    { name: 'Input in one session', tone: PARTS.fresh.tone, tokens: tokens.fresh }, { name: 'Output in one session', tone: PARTS.output.tone, tokens: tokens.output }]) : null;
}

function agentInputs(session, model, drafts, { customPrices, date, isCached, workingDays }) {
  const isSupported = isCachingSupported(model, date);
  const field = (target, label, limit, details) => labNumber(drafts, 'session', target, label, session[target], limit, details);
  return html`<form class="inputs" id="agent-inputs">
    ${modelButton('session', session.modelId, customPrices, date)}
    ${presetPicker('session-preset', SESSION_PRESETS, findActivePreset(SESSION_PRESETS, session))}
    ${field('calls', 'Model calls', 'calls', { unit: 'calls' })}
    ${field('startTokens', 'Tokens at the start', 'tokens', { unit: 'tokens' })}
    ${field('growthTokens', 'New tokens each call', 'tokens', { unit: 'tokens' })}
    ${field('outputTokens', 'Output each call', 'tokens', { unit: 'tokens' })}
    ${field('sessionsPerMonth', 'Sessions a month', 'sessions', { unit: 'sessions' })}
    ${switchField({ id: 'session-cached', field: 'session-cached', label: 'Prompt caching', isOn: isCached, isDisabled: !isSupported, describedBy: isSupported ? null : 'session-cache-hint' })}
    ${isSupported ? null : unsupportedCacheHint('session-cache-hint', model, date, session.isCached ? 'Caching turns back on when you choose a model that has it.' : null)}
    <details id="agent-more"><summary>More settings: retries, shortening, subagents</summary><div class="details-body">
      ${labNumber(drafts, 'working-days', 'workingDays', 'Working days a month', workingDays, 'workingDays', { id: 'agent-working-days', hasSlider: false })}
      ${field('trimAtTokens', 'Shorten the conversation at', 'trim', { hasSlider: false, suffix: 'tokens', hint: '0 means it is never shortened.' })}
      ${isCached ? field('cacheMissEvery', 'Cache expires every', 'missInterval', { hasSlider: false, suffix: 'calls', hint: '0 means never during the session.' }) : null}
      ${field('retryPercent', 'Extra calls from retries', 'percent', { hasSlider: false, suffix: '%' })}
      ${field('subagents', 'Subagents', 'subagents', { hasSlider: false })}
      ${session.subagents > 0 ? html`${field('subagentCalls', 'Calls by each subagent', 'calls', { hasSlider: false })}
        ${optionalModel({ field: 'subagent', label: 'Model for subagents', modelId: session.subagentModelId, emptyLabel: 'Same as the main agent', customPrices, date })}` : null}
    </div></details>
    ${priceEditor('session', model, drafts, { customPrices, date, priceNames: isSupported ? ['input', 'cached', 'write', 'output'] : ['input', 'output'] })}
    ${session.subagents > 0 && session.subagentModelId && session.subagentModelId !== session.modelId ? priceEditor('subagent', findModel(session.subagentModelId), drafts, { customPrices, date, priceNames: ['input', 'cached', 'write', 'output'] }) : null}
  </form>`;
}

function agentResult({ session, model, estimate, customPrices, date, workingDays }, view) {
  const { run, withoutCache, usesCache, cacheProblem, contextProblem, callLimit, subagentProblem } = estimate;
  const monthly = run.cost * session.sessionsPerMonth;
  const isCacheCheaper = usesCache && withoutCache.cost > run.cost;
  const prices = findPrices(model, { customPrices, date });
  const names = { ...PARTS, written: { ...PARTS.written, name: prices.write === prices.input ? 'New input' : PARTS.written.name } };
  const parts = Object.entries(run.main.parts).filter(([, amount]) => amount > 0).map(([part, amount]) => ({ part, amount, ...names[part] }));
  const callCost = `${formatEstimate(run.main.cost / run.main.callCosts.length)} a call`;
  const sessionLabel = subagentProblem ? 'Without the subagents' : contextProblem ? `Up to call ${formatNumber(callLimit)}` : 'One session';
  return html`<dl class="figures" id="agent-figures">
      ${kpi({ id: 'agent-session', label: sessionLabel, amount: run.cost, text: formatEstimate(run.cost), size: 'large', detail: cacheProblem ? 'Without caching' : `${callCost}${customPrices[model.id] ? ', your prices' : ''}` })}
      ${kpi({ id: 'agent-day', label: 'A working day', amount: monthly / workingDays, text: formatEstimate(monthly / workingDays), detail: `${workingDays} days a month` })}
      ${kpi({ id: 'agent-month', label: 'A month', amount: monthly, text: formatEstimate(monthly), detail: `${formatNumber(session.sessionsPerMonth)} sessions` })}
      ${kpi({ id: 'agent-year', label: 'A year', amount: monthly * MONTHS_PER_YEAR, text: formatEstimate(monthly * MONTHS_PER_YEAR), detail: 'At the same pace' })}
      ${isCacheCheaper ? kpi({ id: 'agent-cache', label: 'Saved by caching', text: `${Math.round((1 - run.cost / withoutCache.cost) * PERCENT)}%`, tone: 'good', detail: `${formatEstimate(withoutCache.cost)} without it` }) : null}
      ${cacheProblem ? kpi({ id: 'agent-cache', label: 'Saved by caching', text: 'Unknown', detail: 'Cache price is missing' }) : null}</dl>
    <section class="panel" id="agent-chart-panel"><div class="panel-header"><h2>${view.agentChart === 'total' ? 'The bill during one session' : 'What each call costs'}</h2>
      ${segmentedControl({ id: 'agent-chart-view', legend: 'Chart', isLegendHidden: true, options: [{ value: 'total', label: 'Running total' }, { value: 'calls', label: 'Each call' }], selected: view.agentChart })}</div>
      ${view.agentChart === 'total' ? totalChart(estimate) : callChart(run, parts)}</section>
    <section class="panel" id="agent-parts"><h2>Where the money goes</h2>${stackedBar(parts)}
      <ul class="part-list">${parts.map(({ part, amount, tone, name }) => html`<li><span class="swatch" data-tone="${tone}" aria-hidden="true"></span><span>${name}</span><span class="hint">${formatNumber(run.main.tokens[part])} tokens</span><span class="amount">${formatEstimate(amount)}</span></li>`)}
      ${run.subagentCost > 0 ? html`<li><span class="swatch" data-tone="none" aria-hidden="true"></span><span>Subagents</span><span class="hint">not in the bar</span><span class="amount">${formatEstimate(run.subagentCost)}</span></li>` : null}</ul></section>`;
}

function totalChart({ run, withoutCache, usesCache }) {
  const listTotals = ({ main }) => main.callCosts.map(({ cumulativeCost }) => cumulativeCost);
  const series = [{ name: usesCache ? 'With caching' : 'Without caching', tone: 'first', isFilled: true, values: listTotals(run) }];
  if (usesCache) series.push({ name: 'Without caching', tone: 'second', values: listTotals(withoutCache) });
  return lineChart({ id: 'agent-chart', title: 'Running total of the main session', positionName: 'Call', positions: run.main.callCosts.map(({ call }) => call), formatValue: formatEstimate, hasEndValues: true, differenceName: 'Saved', series });
}

function callChart(run, parts) {
  return columnChart({ id: 'agent-chart', title: 'Cost of each call in the main session', positionName: 'Call', positions: run.main.callCosts.map(({ call }) => call), formatValue: formatEstimate, hasTotal: true,
    series: parts.map(({ part, name, tone }) => ({ name, tone, values: run.main.callCosts.map((callCost) => callCost.parts[part]) })) });
}
