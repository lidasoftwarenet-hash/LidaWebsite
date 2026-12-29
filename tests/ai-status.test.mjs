import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const script = readFileSync(new URL('../tools/ai-status/app.js', import.meta.url), 'utf8')
  .replace(/\(function createModal\(\) \{[\s\S]*?\n\}\)\(\);/, '')
  .replace(/\ninit\(\);\s*$/, '');

function dashboard(initialTime = Date.UTC(2026, 11, 29, 8, 0)) {
  let now = initialTime;
  const nodes = new Map();
  const cache = new Map();
  const toasts = [];
  const timers = [];
  const context = vm.createContext({
    Date: class extends Date { static now() { return now; } },
    document: {
      getElementById(id) {
        if (!nodes.has(id)) nodes.set(id, { classList: { add() {}, remove() {} },
          dataset: {}, style: {}, querySelector: () => nodes.get('backendLabel') });
        return nodes.get(id);
      },
      querySelectorAll: () => [],
    },
    localStorage: { getItem(key) { return cache.get(key) ?? null; }, setItem(key, value) { cache.set(key, value); } },
    AbortSignal,
    setTimeout(_, delay) { timers.push(delay); return timers.length; },
    clearTimeout() {},
  });
  context.document.getElementById('backendLabel');
  const api = vm.runInContext(script + `
    renderAllCards = () => {};
    updateCommandStrip = () => updateCountdown();
    showToast = message => recordToast(message);
    ({state, PROVIDERS, normalizeLatest, normalizeHistory, renderCard, displayStatus,
      refreshAll, loadCache, recentDays, daysOperationalText, buildHistoryHtml, labelFor})
  `, Object.assign(context, { recordToast: toast => toasts.push(toast) }));
  return { ...api, nodes, cache, toasts, timers, context, now: () => now, advance: ms => { now += ms; } };
}

function backendRow(id, now, state, options = {}) {
  const iso = time => new Date(time).toISOString();
  return {
    provider: id, status: state, status_detail: state,
    checked_at: iso(now - 120_000),
    stale_after_ms: 600_000, monitoring_interval_ms: 300_000,
    server_time: iso(now), next_check_at: iso(now + 60_000), last_completed_slot_at: iso(now - 240_000),
    response_time_ms: state === 'operational' ? 25 : null,
    last_successful_check: { status: 'operational', checked_at: iso(now - 120_000) },
    ...options,
  };
}

const response = data => ({ ok: true, status: 200, json: async () => data });
const failed = { ok: false, status: 503 };

test('frontend registry matches the dashboard API across all nine providers', () => {
  const d = dashboard();
  assert.deepEqual(Array.from(d.PROVIDERS, p => p.backendId).sort(),
    ['anthropic', 'cohere', 'deepseek', 'gemini', 'groq', 'mistral', 'openai', 'perplexity', 'xai']);
  assert.equal(d.PROVIDERS.find(p => p.id === 'google').backendId, 'gemini');
});

test('cards distinguish outage severities, maintenance, reachability and unsupported feeds', () => {
  const d = dashboard();
  const p = d.PROVIDERS[0];
  for (const [status, badge] of [
    ['operational', 'Operational'], ['degraded', 'Degraded performance'], ['partial_outage', 'Partial outage'],
    ['major_outage', 'Major outage'], ['maintenance', 'Scheduled maintenance'],
    ['unreachable', 'Unreachable'], ['unknown', 'Unknown'], ['unsupported', 'Unsupported'],
  ]) {
    const row = backendRow(p.backendId, d.now(), status, {
      source: '<unsafe>', description: '<img src=x>', response_time_ms: 25,
    });
    const parsed = d.normalizeLatest([row]).latest[p.backendId];
    const card = d.renderCard(p, d.displayStatus(parsed, d.now()));
    assert.match(card, new RegExp(`status-indicator"></span>\\s+${badge}`));
    assert.match(card, /&lt;unsafe&gt;/);
    assert.doesNotMatch(card, /<img src=x>/);
    assert.equal(card.includes('25 ms'), ['operational', 'degraded', 'partial_outage', 'major_outage', 'maintenance'].includes(status));
  }
});

test('old confirmation remains visible without presenting stale or failed results as healthy', () => {
  const d = dashboard();
  const p = d.PROVIDERS[0];
  const row = backendRow(p.backendId, d.now(), 'operational');
  const parsed = d.normalizeLatest([row]).latest[p.backendId];
  d.advance(481_000);
  const old = d.displayStatus(parsed, d.now());
  assert.equal(old.state, 'stale');
  assert.match(d.renderCard(p, old), /Last successful check: Operational.*stale/);
  const failed = d.displayStatus({ ...parsed, state: 'unreachable' }, d.now());
  assert.equal(failed.state, 'unreachable');
  assert.match(d.renderCard(p, failed), /Last successful check: Operational.*stale/);
  const invalid = d.normalizeLatest([{ ...row, checked_at: 'invalid' }]).latest[p.backendId];
  assert.equal(d.displayStatus(invalid, d.now()).state, 'unknown');
});

test('failed latest refresh preserves cache timestamps while valid history updates independently', async () => {
  const d = dashboard();
  const row = backendRow('openai', d.now(), 'operational');
  const historyDay = { date: '2026-12-29', status: 'operational', checks: 4, successful_checks: 3, operational_checks: 2 };
  d.context.fetch = async url => response(url.includes('/latest') ? [row] : { openai: [historyDay] });
  await d.refreshAll(true);
  const first = d.state.latestSavedAt;
  assert.equal(d.state.transport, 'online');
  assert.equal(d.nodes.get('countdown').textContent, '1:00');
  assert.equal(d.timers.at(-1), 76_000);
  assert.equal(d.daysOperationalText(d.recentDays('openai')), '66.7%');

  d.advance(30_000);
  d.context.fetch = async url => url.includes('/latest') ? failed : response({
    openai: [{ ...historyDay, status_detail: 'partial_outage' }],
  });
  await d.refreshAll(true);
  assert.equal(d.state.transport, 'unavailable');
  assert.equal(d.state.historyTransport, 'online');
  assert.equal(d.state.latestSavedAt, first);
  assert.equal(d.state.historySavedAt, d.now());
  assert.ok(d.nodes.get('globalText').textContent.includes('unavailable'));
  assert.match(d.buildHistoryHtml('openai'), /Partial outage.*3\/4 confirmed checks/);
  assert.notEqual(d.toasts.at(-1), 'Dashboard refreshed');
  const cached = JSON.parse([...d.cache.values()][0]);
  assert.equal(cached.latestSavedAt, first);
  assert.equal(cached.latest[0].last_successful_check.checked_at, row.last_successful_check.checked_at);
});

test('invalid latest responses cannot make unsupported or never-checked data green', async () => {
  const d = dashboard();
  d.context.fetch = async url => response(url.includes('/latest') ? { invalid: true } : {});
  await d.refreshAll();
  assert.equal(d.state.transport, 'invalid');
  assert.equal(d.state.latestSavedAt, 0);
  assert.equal(d.state.statuses.openai.state, 'unknown');
  assert.notEqual(d.nodes.get('globalBanner').className, 'operational');
  assert.equal(d.nodes.get('updatedLabel').textContent, 'No confirmed checks yet');
});

test('rate-limited refresh respects Retry-After and reports a neutral state', async () => {
  const d = dashboard();
  let count = 0;
  d.context.fetch = async () => {
    count++;
    return { status: 429, headers: new Headers({ 'Retry-After': '900' }) };
  };
  await d.refreshAll();
  assert.equal(d.timers.at(-1), 900_000);
  assert.equal(d.state.transport, 'rate_limited');
  await d.refreshAll(true);
  assert.equal(count, 2);
  assert.notEqual(d.nodes.get('globalBanner').className, 'operational');
});

test('history is validated and missing calendar days have neutral blocks', () => {
  const d = dashboard();
  assert.equal(d.normalizeHistory({ openai: [{ date: '2026-02-31', status: 'operational' }] }), null);
  d.state.history = d.normalizeHistory({ openai: [
    { date: '2026-12-27', status: 'operational', checks: 1 },
    { date: '2026-12-29', status_detail: 'major_outage', status: 'outage', checks: 1 },
  ] });
  const slots = d.recentDays('openai');
  assert.equal(slots.length, 90);
  assert.equal(slots.at(-2).date, '2026-12-28');
  assert.equal(slots.at(-2).checks, 0);
  assert.match(d.buildHistoryHtml('openai'), /Major outage/);
});

test('a read during an in-progress monitoring slot schedules one bounded catch-up refresh', async () => {
  const d = dashboard();
  const now = d.now();
  const row = backendRow('openai', now, 'operational', {
    next_check_at: new Date(now + 300_000).toISOString(),
    last_completed_slot_at: new Date(now - 300_000).toISOString(),
  });
  d.context.fetch = async url => response(url.includes('/latest') ? [row] : {});
  await d.refreshAll();
  assert.equal(d.timers.at(-1), 16_000);
  d.advance(16_000);
  await d.refreshAll();
  assert.equal(d.timers.at(-1), 316_000);
});
