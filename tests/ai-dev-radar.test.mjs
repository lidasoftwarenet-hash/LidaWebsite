import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { compareVersions, countVersionsBehind, DAY, decideUpdate, describeDistance, describeEvidence, findAxisMaximum,
  findRadarRadius, findSafeUrl, formatAge, formatDateTime, normalizeVersion, readPreferences, savePreferences, startVisit,
  STORAGE_KEY } from '../tools/ai-dev-radar/radar-core.js';
import { createLocalServer, respondFromFixture } from '../scripts/ai-dev-radar-local.mjs';

const now = Date.parse('2027-01-10T12:00:00Z');
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const tool = (code, options = {}) => ({
  name: 'Example', coverage: { releases: 'versioned' }, sources: [{ type: 'github_releases', isStale: false }],
  latestRelease: { version: '2.1.10', publishedAt: new Date(now - 5 * 3_600_000).toISOString() },
  signal: { code, regressionReports: code === 'elevated_reports' ? 17 : null }, ...options,
});
const memory = initial => {
  const values = new Map(initial === undefined ? [] : [[STORAGE_KEY, initial]]);
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
};

test('versions are ordered by number, with pre-releases before the stable version', () => {
  const ordered = ['2.1.9', '2.1.10-alpha.2', '2.1.10-alpha.10', '2.1.10-beta.1', '2.1.10', '2.2.0'];
  assert.deepEqual([...ordered].reverse().sort(compareVersions), ordered);
  assert.equal(normalizeVersion(' v2.1.10 '), '2.1.10');
  assert.equal(normalizeVersion('rust-v0.180.0'), '0.180.0');
  for (const value of ['', null, 'latest', '2.1', '2.1.1 <img>']) assert.equal(normalizeVersion(value), null);
});

test('the number of releases behind excludes pre-releases and admits an incomplete list', () => {
  const releases = ['2.1.10', '2.1.9', '2.1.8'].map(version => ({ version, isPrerelease: false }));
  releases.push({ version: '2.2.0-alpha.1', isPrerelease: true }, { version: null, isPrerelease: false });
  const distance = (...values) => describeDistance(countVersionsBehind(...values));
  assert.equal(distance('2.1.10', releases), 'Up to date');
  assert.equal(distance('2.1.9', releases), '1 release behind');
  assert.equal(distance('1.0.0', releases), 'At least 3 releases behind');
  assert.equal(distance('2.1.8', releases), '2 releases behind');
});

test('update advice follows the signal and never treats missing data as safe', () => {
  const title = (code, installed = '2.1.9', options) => decideUpdate({ tool: tool(code, options), installed, now }).title;
  assert.equal(title('elevated_reports'), 'Hold off on this update');
  assert.equal(title('too_early'), `Wait until ${formatDateTime(now + 43 * 3_600_000)}`);
  assert.equal(title('no_unusual_signal'), 'Update when convenient');
  assert.equal(title('not_enough_data'), 'Read the release notes first');
  assert.equal(title('a_future_signal'), 'Read the release notes first');
  assert.equal(title('elevated_reports', '2.1.10'), 'Up to date, with reported problems');
  assert.equal(title('no_unusual_signal', '2.1.10'), 'You are up to date');
  assert.equal(title('no_unusual_signal', '2.2.0-alpha.1'), 'You are ahead of stable');
  assert.equal(title('not_enough_data', null, { coverage: { releases: 'changelog_only' } }), 'Read the changelog first');
  assert.equal(title('not_enough_data', null, { latestRelease: null }), 'No release data yet');
  const stale = decideUpdate({ tool: tool('no_unusual_signal', { sources: [{ type: 'github_releases', isStale: true }] }), installed: null, now });
  assert.match(stale.reasons.join(' '), /not checked this tool recently/);
});

test('the last visit is correct for first, same-day and later visits', () => {
  const first = startVisit(readPreferences(memory()), now);
  assert.equal(first.baselineAt, null);
  const reload = startVisit(first, now + 60_000);
  assert.equal(reload.baselineAt, null, 'a reload counted as a new visit');
  const sameDay = startVisit(reload, now + 5 * 3_600_000);
  assert.equal(sameDay.baselineAt, now + 60_000);
  assert.equal(startVisit(sameDay, now + 5 * 3_600_000 + 60_000).baselineAt, now + 60_000, 'a reload lost the last visit');
  assert.equal(startVisit(sameDay, now + 3 * DAY).baselineAt, now + 5 * 3_600_000);
  assert.equal(startVisit({ ...first, lastSeenAt: now + DAY }, now).baselineAt, null, 'a visit in the future was trusted');
});

test('damaged or blocked storage falls back to defaults', () => {
  const defaults = readPreferences(memory());
  assert.deepEqual(defaults, { followed: [], installed: {}, includePrerelease: false, theme: 'system', lastSeenAt: null, baselineAt: null });
  for (const value of ['{', 'null', '[]', '{"followed":"x","installed":{"a":"<b>"},"theme":"pink"}']) {
    assert.deepEqual(readPreferences(memory(value)), defaults, value);
  }
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.deepEqual(readPreferences(blocked), defaults);
  assert.equal(savePreferences(blocked, defaults), false);
});

test('only expected secure sources become links', () => {
  assert.equal(findSafeUrl('https://github.com/cline/cline/issues/1'), 'https://github.com/cline/cline/issues/1');
  for (const value of ['http://github.com/a', 'javascript:alert(1)', 'https://github.com.example.org/', 'https://user@github.com/', null, 'x']) {
    assert.equal(findSafeUrl(value), null, String(value));
  }
});

test('labels, ages, axis and radar positions are stable', () => {
  assert.equal(describeEvidence({ evidenceLevel: 'fixed', fixedInVersion: '1.2.3' }), 'Fix referenced in 1.2.3');
  assert.equal(describeEvidence({ evidenceLevel: 'reported' }), 'User report, unconfirmed');
  assert.equal(formatAge(now - 3 * DAY, now), '3 days ago');
  assert.equal(formatAge(now - 10_000, now), 'just now');
  assert.deepEqual([[0], [5], [17], [32], [90]].map(findAxisMaximum), [4, 5, 20, 40, 100]);
  const radius = days => findRadarRadius(new Date(now - days * DAY).toISOString(), now);
  assert.ok(radius(0) === 0 && radius(1) < radius(7) && radius(30) === 1 && radius(90) === 1);
});

let server;
let address;
before(async () => {
  server = createLocalServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  address = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('the local environment follows the Radar contract and serves only public files', async () => {
  const get = async path => {
    const response = await fetch(address + path);
    return [response.status, await response.json()];
  };
  const [, overview] = await get('/api/ai-dev-radar/overview');
  assert.equal(overview.tools.length, 7);
  for (const entry of overview.tools) {
    assert.deepEqual(Object.keys(entry).sort(), ['channels', 'coverage', 'id', 'latestRelease', 'name', 'notice', 'serviceStatus', 'signal', 'sources']);
  }
  const numbers = [];
  for (let cursor = ''; cursor !== null;) {
    const [, page] = await get(`/api/ai-dev-radar/tools/claude-code/issues?kind=regression&limit=20${cursor && `&cursor=${cursor}`}`);
    assert.equal(page.coverage, 'public_tracker');
    numbers.push(...page.items.map(({ number }) => number));
    cursor = page.nextCursor;
  }
  assert.equal(new Set(numbers).size, numbers.length);
  assert.ok(numbers.length > 20);
  const code = async path => (([status, body]) => [status, body.code])(await get('/api/ai-dev-radar' + path));
  assert.deepEqual(await code('/tools/unknown/issues'), [404, 'TOOL_NOT_FOUND']);
  assert.deepEqual(await code('/tools/cursor/compare?from=1.0.0&to=1.0.1'), [422, 'COMPARISON_NOT_SUPPORTED']);
  assert.deepEqual(await code('/timeline?limit=101'), [400, 'INVALID_REQUEST']);
  assert.throws(() => respondFromFixture('/overview', new URLSearchParams(), { state: 'unavailable' }), { code: 'RADAR_UNAVAILABLE' });
  assert.equal((await fetch(address + '/tools/ai-dev-radar')).status, 200);
  for (const path of ['/.git/config', '/package.json', '/%2e%2e/secret', '/tests/fixtures/ai-dev-radar.json']) {
    assert.equal((await fetch(address + path)).status, 404, path);
  }
});

test('the page inserts external text safely and is registered across the site', () => {
  const application = read('tools/ai-dev-radar/app.js');
  assert.doesNotMatch(application, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(/);
  const page = read('tools/ai-dev-radar/index.html');
  for (const component of ['site-nav-v2', 'site-footer-v2', 'analytics.js', 'tool-facts.css']) assert.ok(page.includes(component), component);
  const catalog = JSON.parse(read('tools/toolSList/tools.json'));
  assert.equal(catalog.filter(({ id }) => id === 'ai-dev-radar').length, 1);
  assert.ok(read('tools/toolSList/tools.html').includes(`lists ${catalog.length} developer tools`));
  for (const path of ['index.html', 'sitemap.xml', 'llms.txt', 'components/site-footer-v2.js', 'tools/ai-status/index.html',
    'tools/ai-selector/index.html', 'dev-news.html']) assert.ok(read(path).includes('tools/ai-dev-radar'), path);
  assert.ok(read('sitemap.xml').includes('/usecase-ai-dev-radar<'));
});
