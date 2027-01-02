import { columnChart, lineChart, stackedBar } from './charts.js';
import { kpi, segmentedControl, switchField } from './controls.js';
import { calculateAgentRun, findModel, MONTHS_PER_YEAR } from './cost-engine.js';
import { html } from './dom.js';
import { formatEstimate, formatNumber } from './format.js';
import { announcedChanges, cacheOrigin, explanation, labHeader, labNumber, modelButton, presetPicker, priceOrigin, problemMessage } from './lab-parts.js';
import { findActivePreset, SESSION_PRESETS } from './workloads.js';

const PERCENT = 100;
const PARTS = {
  read: { name: 'Cached input', tone: 'first' },
  written: { name: 'Cache writes', tone: 'second' },
  fresh: { name: 'Input without cache', tone: 'second' },
  output: { name: 'Output', tone: 'third' },
};

export function agentLab({ session }, drafts, view, date) {
  const model = findModel(session.modelId);
  const run = calculateAgentRun(session, date);
  return html`${labHeader('agent', 'What does one agent session cost?', 'An agent sends the whole conversation again on every call. Watch how that adds up.')}
  <div class="lab-layout">
    ${agentInputs(session, drafts)}
    <div class="output" id="agent-output">${run.cost === null ? problemMessage(run.problem) : agentResult(session, run, view, date)}
      ${announcedChanges(model, date)}
      ${explanation('agent-explanation', 'Assumes every call adds the same number of tokens, at list prices. Real sessions vary.', [
        { term: 'Each call', text: 'Pays for the conversation so far, plus its own output. Thinking tokens count as output.' },
        { term: 'Caching', text: session.isCached ? html`The part already sent is charged at the lower cached price. Only new tokens are written to the cache. ${cacheOrigin(model, date)}` : 'Off, so every call pays the full input price.' },
        { term: 'Examples', text: 'The example workloads are made up. Replace them with your own numbers.' },
        { term: 'Prices', text: priceOrigin(model) }])}</div>
  </div>`;
}

function agentInputs(session, drafts) {
  const field = (target, label, limit, details) => labNumber(drafts, 'session', target, label, session[target], limit, details);
  return html`<form class="inputs" id="agent-inputs">
    ${modelButton('session', session.modelId)}
    ${presetPicker('session-preset', SESSION_PRESETS, findActivePreset(SESSION_PRESETS, session))}
    ${field('calls', 'Model calls', 'calls', { unit: 'calls' })}
    ${field('startTokens', 'Tokens at the start', 'tokens', { unit: 'tokens' })}
    ${field('growthTokens', 'New tokens each call', 'tokens', { unit: 'tokens' })}
    ${field('outputTokens', 'Output each call', 'tokens', { unit: 'tokens' })}
    ${field('sessionsPerMonth', 'Sessions a month', 'sessions', { unit: 'sessions' })}
    ${switchField({ id: 'session-cached', field: 'session-cached', label: 'Prompt caching', isOn: session.isCached })}
    <details id="agent-more"><summary>Retries, cache misses, subagents</summary><div class="details-body">
      ${session.isCached ? field('cacheMissEvery', 'Cache expires every', 'missInterval', { hasSlider: false, suffix: 'calls', hint: '0 means never during the session.' }) : null}
      ${field('retryPercent', 'Extra calls from retries', 'percent', { hasSlider: false, suffix: '%' })}
      ${field('subagents', 'Subagents', 'subagents', { hasSlider: false })}
      ${session.subagents > 0 ? field('subagentCalls', 'Calls by each subagent', 'calls', { hasSlider: false }) : null}
    </div></details>
  </form>`;
}

function agentResult(session, run, view, date) {
  const withoutCache = calculateAgentRun({ ...session, isCached: false }, date);
  const monthly = run.cost * session.sessionsPerMonth;
  const isCacheCheaper = session.isCached && withoutCache.cost > run.cost;
  const parts = Object.entries(run.main.parts).filter(([, amount]) => amount > 0);
  return html`<dl class="figures" id="agent-figures">
      ${kpi({ id: 'agent-session', label: 'One session', amount: run.cost, text: formatEstimate(run.cost), size: 'large', detail: 'Estimated at API rates' })}
      ${kpi({ id: 'agent-month', label: 'A month', amount: monthly, text: formatEstimate(monthly), detail: `${formatNumber(session.sessionsPerMonth)} sessions` })}
      ${kpi({ id: 'agent-year', label: 'A year', amount: monthly * MONTHS_PER_YEAR, text: formatEstimate(monthly * MONTHS_PER_YEAR), detail: 'At the same pace' })}
      ${isCacheCheaper ? kpi({ id: 'agent-cache', label: 'Saved by caching', text: `${Math.round((1 - run.cost / withoutCache.cost) * PERCENT)}%`, tone: 'good', detail: `${formatEstimate(withoutCache.cost)} without it` }) : null}</dl>
    <section class="panel" id="agent-chart-panel"><div class="panel-header"><h2>${view.agentChart === 'total' ? 'The bill during one session' : 'What each call costs'}</h2>
      ${segmentedControl({ id: 'agent-chart-view', legend: 'Chart', isLegendHidden: true, options: [{ value: 'total', label: 'Running total' }, { value: 'calls', label: 'Each call' }], selected: view.agentChart })}</div>
      ${view.agentChart === 'total' ? totalChart(session, run, withoutCache) : callChart(run, parts)}</section>
    <section class="panel" id="agent-parts"><h2>Where the money goes</h2>${stackedBar(parts.map(([part, amount]) => ({ amount, tone: PARTS[part].tone })))}
      <ul class="part-list">${parts.map(([part, amount]) => html`<li><span class="swatch" data-tone="${PARTS[part].tone}" aria-hidden="true"></span><span>${PARTS[part].name}</span><span class="hint">${formatNumber(run.main.tokens[part])} tokens</span><span class="amount">${formatEstimate(amount)}</span></li>`)}
      ${run.subagentCost > 0 ? html`<li><span class="swatch" data-tone="none" aria-hidden="true"></span><span>Subagents</span><span class="hint">not in the bar</span><span class="amount">${formatEstimate(run.subagentCost)}</span></li>` : null}</ul></section>`;
}

function totalChart(session, run, withoutCache) {
  const listTotals = ({ main }) => main.callCosts.map(({ cumulativeCost }) => cumulativeCost);
  const series = [{ name: session.isCached ? 'With caching' : 'Without caching', tone: 'first', isFilled: true, values: listTotals(run) }];
  if (session.isCached && withoutCache.cost !== null) series.push({ name: 'Without caching', tone: 'second', values: listTotals(withoutCache) });
  return lineChart({ id: 'agent-chart', title: 'Running total of the main session', positionName: 'Call', positions: run.main.callCosts.map(({ call }) => call), formatValue: formatEstimate, hasEndValues: true, differenceName: 'Saved', series });
}

function callChart(run, parts) {
  return columnChart({ id: 'agent-chart', title: 'Cost of each call in the main session', positionName: 'Call', positions: run.main.callCosts.map(({ call }) => call), formatValue: formatEstimate, hasTotal: true,
    series: parts.map(([part]) => ({ ...PARTS[part], values: run.main.callCosts.map((callCost) => callCost.parts[part]) })) });
}
