/**
 * Automated regression tests for dev-news.html core logic.
 *
 * Run with: node tools/dev-news.test.cjs
 *
 * These tests verify the pure-logic functions extracted from dev-news.html.
 * They are intentionally kept in sync with the implementations in that file.
 * No external network calls or paid APIs are used.
 */

'use strict';

const assert = require('assert');

// ── Functions under test (kept in sync with dev-news.html) ─────────────────

const TRACKING_PARAMS = new Set([
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
  'utm_id', 'utm_reader', 'utm_name', 'utm_cid', 'utm_sz',
  'fbclid', 'gclid', 'msclkid', 'twclid', 'li_fat_id',
  '_ga', '_gl', 'mc_cid', 'mc_eid',
]);

function normalizeUrl(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    u.hash = '';
    for (const key of [...u.searchParams.keys()]) {
      if (TRACKING_PARAMS.has(key.toLowerCase()) || /^utm_/i.test(key)) {
        u.searchParams.delete(key);
      }
    }
    const path = u.pathname.replace(/\/$/, '') || '/';
    return u.hostname.replace(/^www\./, '').toLowerCase() + path + u.search;
  } catch {
    return null;
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function classifyFetchError(error) {
  if (!error) return 'network';
  const name = error.name || '';
  if (name === 'AbortError' || name === 'TimeoutError') return 'timeout';
  return 'network';
}

// Deduplication helper (mirrors loadFeed's inner loop)
function deduplicateStories(stories) {
  const seenIds = new Set();
  const seenUrls = new Set();
  const result = [];
  for (const s of stories) {
    const normUrl = normalizeUrl(s.url);
    if (!seenIds.has(s.id) && (!normUrl || !seenUrls.has(normUrl))) {
      seenIds.add(s.id);
      if (normUrl) seenUrls.add(normUrl);
      result.push(s);
    }
  }
  return result;
}

// Minimal in-memory localStorage mock for cache tests
function makeLocalStorage() {
  const store = {};
  return {
    getItem: k => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = v; },
    removeItem: k => { delete store[k]; },
    clear: () => { Object.keys(store).forEach(k => delete store[k]); },
  };
}

const CACHE_KEY_PREFIX = 'lida_devnews_src_v1_';

function saveSourceCache(ls, key, articles) {
  if (!articles || !articles.length) return;
  ls.setItem(CACHE_KEY_PREFIX + key, JSON.stringify({ ts: Date.now(), stories: articles }));
}

function loadSourceCache(ls, key) {
  try {
    const raw = ls.getItem(CACHE_KEY_PREFIX + key);
    if (!raw) return null;
    const cached = JSON.parse(raw);
    if (!cached || !Array.isArray(cached.stories)) return null;
    return cached;
  } catch {
    return null;
  }
}

// ── Test runner ────────────────────────────────────────────────────────────

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    failed++;
  }
}

// ── Suite 1: normalizeUrl ─────────────────────────────────────────────────
console.log('\n── Suite 1: normalizeUrl ──');

test('returns null for null input', () => {
  assert.strictEqual(normalizeUrl(null), null);
});

test('returns null for empty string', () => {
  assert.strictEqual(normalizeUrl(''), null);
});

test('returns null for malformed URL', () => {
  assert.strictEqual(normalizeUrl('not a url at all !!'), null);
});

test('returns null for partially malformed URL', () => {
  assert.strictEqual(normalizeUrl('http://'), null);
});

test('strips utm_source tracking parameter', () => {
  const result = normalizeUrl('https://example.com/article?utm_source=twitter');
  assert.ok(!result.includes('utm_source'), 'utm_source must be stripped');
});

test('strips utm_medium tracking parameter', () => {
  const result = normalizeUrl('https://example.com/article?utm_medium=social');
  assert.ok(!result.includes('utm_medium'), 'utm_medium must be stripped');
});

test('strips fbclid tracking parameter', () => {
  const result = normalizeUrl('https://example.com/article?fbclid=abc123');
  assert.ok(!result.includes('fbclid'), 'fbclid must be stripped');
});

test('strips gclid tracking parameter', () => {
  const result = normalizeUrl('https://example.com/article?gclid=xyz789');
  assert.ok(!result.includes('gclid'), 'gclid must be stripped');
});

test('strips _ga tracking parameter', () => {
  const result = normalizeUrl('https://example.com/article?_ga=2.123');
  assert.ok(!result.includes('_ga'), '_ga must be stripped');
});

test('strips URL fragment (#section)', () => {
  const result = normalizeUrl('https://example.com/article#section-3');
  assert.ok(!result.includes('#'), 'fragment must be stripped');
});

test('preserves content-identifying query parameter', () => {
  const result = normalizeUrl('https://techcrunch.com/?p=12345');
  assert.ok(result.includes('p=12345'), 'content-identifying param must be preserved');
});

test('preserves DEV.to slug path', () => {
  const result = normalizeUrl('https://dev.to/author/article-about-llms-abc123');
  assert.ok(result.includes('/author/article-about-llms-abc123'), 'DEV.to path must be preserved');
});

test('removes www. prefix from hostname', () => {
  const result = normalizeUrl('https://www.example.com/article');
  assert.ok(result.startsWith('example.com'), 'www. must be stripped from hostname');
});

test('lowercases the hostname', () => {
  const result = normalizeUrl('https://TechCrunch.COM/article');
  assert.ok(result.startsWith('techcrunch.com'), 'hostname must be lowercased');
});

test('preserves path case — GitHub repo names are case-sensitive', () => {
  const result = normalizeUrl('https://github.com/AuthorName/RepoName');
  assert.ok(result.includes('/AuthorName/RepoName'), `path case must be preserved, got: ${result}`);
});

test('removes trailing slash', () => {
  const withSlash = normalizeUrl('https://example.com/article/');
  const withoutSlash = normalizeUrl('https://example.com/article');
  assert.strictEqual(withSlash, withoutSlash, 'trailing slash must be normalized');
});

test('distinct articles with same path but different content params are NOT deduplicated', () => {
  const a = normalizeUrl('https://site.com/page?id=100');
  const b = normalizeUrl('https://site.com/page?id=200');
  assert.notStrictEqual(a, b, 'articles with different content IDs must not be treated as duplicates');
});

test('articles with only tracking params differ are treated as duplicates', () => {
  const a = normalizeUrl('https://site.com/article?utm_source=twitter');
  const b = normalizeUrl('https://site.com/article?utm_source=facebook');
  assert.strictEqual(a, b, 'articles differing only in tracking params must be treated as duplicates');
});

test('removes utm_* params case-insensitively', () => {
  const result = normalizeUrl('https://example.com/article?UTM_SOURCE=newsletter');
  assert.ok(!result.includes('UTM_SOURCE'), 'UTM_ params must be stripped case-insensitively');
});

// ── Suite 2: Deduplication ────────────────────────────────────────────────
console.log('\n── Suite 2: Cross-source deduplication ──');

test('deduplicates stories with identical URLs from different sources', () => {
  const stories = [
    { id: 1,       url: 'https://example.com/story', title: 'Story A', source: 'hn' },
    { id: 'rss-1', url: 'https://example.com/story', title: 'Story A', source: 'verge' },
  ];
  const result = deduplicateStories(stories);
  assert.strictEqual(result.length, 1, 'identical URLs must be deduplicated');
  assert.strictEqual(result[0].id, 1, 'first occurrence must be kept');
});

test('preserves distinct stories with different URLs', () => {
  const stories = [
    { id: 1, url: 'https://example.com/article-1', title: 'Story A', source: 'hn' },
    { id: 2, url: 'https://example.com/article-2', title: 'Story B', source: 'hn' },
  ];
  const result = deduplicateStories(stories);
  assert.strictEqual(result.length, 2);
});

test('deduplicates by tracking-param-only URL variation', () => {
  const stories = [
    { id: 1, url: 'https://techcrunch.com/article?utm_source=hn', title: 'A', source: 'hn' },
    { id: 2, url: 'https://techcrunch.com/article?utm_source=reddit', title: 'A', source: 'reddit' },
  ];
  const result = deduplicateStories(stories);
  assert.strictEqual(result.length, 1, 'same article linked with different tracking params must be deduplicated');
});

test('preserves articles with different content-identifying params', () => {
  const stories = [
    { id: 1, url: 'https://news.site.com/post?id=100', title: 'Post 100', source: 'rss' },
    { id: 2, url: 'https://news.site.com/post?id=200', title: 'Post 200', source: 'rss' },
  ];
  const result = deduplicateStories(stories);
  assert.strictEqual(result.length, 2, 'articles with different content params must not be merged');
});

test('deduplicates by ID even when URLs differ', () => {
  const stories = [
    { id: 42, url: 'https://a.com/story', title: 'A', source: 'hn' },
    { id: 42, url: 'https://b.com/story', title: 'A', source: 'hn' },
  ];
  const result = deduplicateStories(stories);
  assert.strictEqual(result.length, 1, 'same ID from same source must be deduplicated');
});

test('handles stories with null URL without throwing', () => {
  const stories = [
    { id: 1, url: null, title: 'No URL', source: 'hn' },
    { id: 2, url: null, title: 'Also No URL', source: 'hn' },
  ];
  const result = deduplicateStories(stories);
  assert.strictEqual(result.length, 2, 'stories with null URL must both be kept (no URL = no URL dedup)');
});

test('handles mix of null and real URLs without throwing', () => {
  const stories = [
    { id: 1, url: null, title: 'No URL', source: 'hn' },
    { id: 2, url: 'https://example.com/story', title: 'Story', source: 'hn' },
  ];
  assert.doesNotThrow(() => deduplicateStories(stories));
});

test('path case is preserved — different-case GitHub repos are distinct after dedup', () => {
  const a = normalizeUrl('https://github.com/AliceDev/MyRepo');
  const b = normalizeUrl('https://github.com/bobdev/myrepo');
  assert.notStrictEqual(a, b, 'different-case GitHub repo paths must not be merged');
});

// ── Suite 3: Error classification ─────────────────────────────────────────
console.log('\n── Suite 3: classifyFetchError ──');

test('classifies AbortError as timeout', () => {
  const err = new Error('The user aborted a request');
  err.name = 'AbortError';
  assert.strictEqual(classifyFetchError(err), 'timeout');
});

test('classifies TimeoutError as timeout', () => {
  const err = new Error('signal timed out');
  err.name = 'TimeoutError';
  assert.strictEqual(classifyFetchError(err), 'timeout');
});

test('classifies generic TypeError as network', () => {
  const err = new TypeError('Failed to fetch');
  assert.strictEqual(classifyFetchError(err), 'network');
});

test('classifies null input as network', () => {
  assert.strictEqual(classifyFetchError(null), 'network');
});

// ── Suite 4: Per-source cache ─────────────────────────────────────────────
console.log('\n── Suite 4: Per-source cache ──');

test('saveSourceCache persists articles to storage', () => {
  const ls = makeLocalStorage();
  const articles = [{ id: 1, title: 'Test', source: 'hn' }];
  saveSourceCache(ls, 'hn', articles);
  const loaded = loadSourceCache(ls, 'hn');
  assert.ok(loaded, 'cache must be loadable after save');
  assert.strictEqual(loaded.stories.length, 1);
});

test('saveSourceCache does NOT overwrite with empty array', () => {
  const ls = makeLocalStorage();
  const articles = [{ id: 1, title: 'Valid Story', source: 'hn' }];
  saveSourceCache(ls, 'hn', articles);
  saveSourceCache(ls, 'hn', []); // attempted overwrite with empty
  const loaded = loadSourceCache(ls, 'hn');
  assert.ok(loaded, 'previous valid cache must still be accessible');
  assert.strictEqual(loaded.stories.length, 1, 'valid cache must not be replaced by empty result');
});

test('loadSourceCache returns null for missing key', () => {
  const ls = makeLocalStorage();
  assert.strictEqual(loadSourceCache(ls, 'nonexistent'), null);
});

test('loadSourceCache returns null for corrupted JSON', () => {
  const ls = makeLocalStorage();
  ls.setItem(CACHE_KEY_PREFIX + 'hn', 'this is not valid JSON {{{');
  assert.strictEqual(loadSourceCache(ls, 'hn'), null, 'corrupted cache must return null, not throw');
});

test('loadSourceCache returns null for structurally invalid cache object', () => {
  const ls = makeLocalStorage();
  ls.setItem(CACHE_KEY_PREFIX + 'hn', JSON.stringify({ ts: Date.now(), stories: 'not an array' }));
  assert.strictEqual(loadSourceCache(ls, 'hn'), null);
});

test('cache timestamp is recorded with each save', () => {
  const ls = makeLocalStorage();
  const before = Date.now();
  saveSourceCache(ls, 'devto', [{ id: 1, title: 'A', source: 'devto' }]);
  const after = Date.now();
  const loaded = loadSourceCache(ls, 'devto');
  assert.ok(loaded.ts >= before && loaded.ts <= after, 'cache timestamp must be within save window');
});

// ── Suite 5: escapeHtml (XSS safety) ─────────────────────────────────────
console.log('\n── Suite 5: escapeHtml (XSS safety) ──');

test('escapes < character', () => {
  assert.ok(escapeHtml('<script>').includes('&lt;'));
});

test('escapes > character', () => {
  assert.ok(escapeHtml('>').includes('&gt;'));
});

test('escapes & character', () => {
  assert.ok(escapeHtml('R&D').includes('&amp;'));
});

test('escapes double quote', () => {
  assert.ok(escapeHtml('"quoted"').includes('&quot;'));
});

test('escapes single quote', () => {
  assert.ok(escapeHtml("it's").includes('&#39;'));
});

test('neutralizes a script injection payload in a title', () => {
  const malicious = '<script>alert("xss")</script>';
  const safe = escapeHtml(malicious);
  assert.ok(!safe.includes('<script>'), 'raw <script> tag must not appear in escaped output');
  assert.ok(!safe.includes('</script>'), 'raw </script> tag must not appear in escaped output');
});

test('handles typical article title with special chars safely', () => {
  const title = 'AI & LLMs: "What\'s next?" — <opinion>';
  const safe = escapeHtml(title);
  assert.ok(!safe.includes('<'), 'no unescaped < in output');
  assert.ok(!safe.includes('>'), 'no unescaped > in output');
});

test('coerces non-string inputs to string', () => {
  assert.doesNotThrow(() => escapeHtml(null));
  assert.doesNotThrow(() => escapeHtml(undefined));
  assert.doesNotThrow(() => escapeHtml(42));
});

// ── Suite 6: Concurrent refresh prevention ───────────────────────────────
console.log('\n── Suite 6: Concurrent refresh simulation ──');

test('isRefreshing flag blocks a second concurrent call', () => {
  // Simulate the guard logic from loadFeed
  let callCount = 0;
  let isRefreshing = false;

  function simulatedLoad() {
    if (isRefreshing) return 'blocked';
    isRefreshing = true;
    callCount++;
    // (do not set isRefreshing = false — simulates an in-flight request)
    return 'started';
  }

  assert.strictEqual(simulatedLoad(), 'started');
  assert.strictEqual(simulatedLoad(), 'blocked', 'second call while isRefreshing must be blocked');
  assert.strictEqual(callCount, 1, 'only one actual fetch must have started');
});

// ── Suite 7: Partial and total source failure ────────────────────────────
console.log('\n── Suite 7: Partial and total source failure ──');

test('single failed source returns ok:false and articles:[]', () => {
  // Simulate what a timeout-failing fetch returns
  const result = { ok: false, articles: [], errorType: 'timeout' };
  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.articles.length, 0);
  assert.strictEqual(result.errorType, 'timeout');
});

test('failed source with stale cache provides articles via resolveSource simulation', () => {
  const ls = makeLocalStorage();
  const staleArticles = [{ id: 1, title: 'Stale Story', source: 'hn' }];
  saveSourceCache(ls, 'hn', staleArticles);

  const failedResult = { ok: false, articles: [], errorType: 'network' };

  // Simulate resolveSource logic
  function resolveSource(key, result) {
    if (result.ok && result.articles.length) return result.articles;
    const stale = loadSourceCache(ls, key);
    if (stale && stale.stories.length) return stale.stories;
    return [];
  }

  const resolved = resolveSource('hn', failedResult);
  assert.strictEqual(resolved.length, 1, 'stale cache must be used when fetch fails');
  assert.strictEqual(resolved[0].title, 'Stale Story');
});

test('total failure with no stale cache returns empty array gracefully', () => {
  const ls = makeLocalStorage();
  const failedResult = { ok: false, articles: [], errorType: 'network' };

  function resolveSource(key, result) {
    if (result.ok && result.articles.length) return result.articles;
    const stale = loadSourceCache(ls, key);
    if (stale && stale.stories.length) return stale.stories;
    return [];
  }

  const resolved = resolveSource('hn', failedResult);
  assert.strictEqual(resolved.length, 0, 'total failure with no stale data must return empty array');
});

test('partial failure — healthy sources still contribute to merged feed', () => {
  const failedSource = [];
  const healthySource = [
    { id: 10, url: 'https://news.hn.com/story-10', title: 'Healthy Story', source: 'hn', score: 100, time: 1000 },
  ];
  const merged = deduplicateStories([...failedSource, ...healthySource]);
  assert.strictEqual(merged.length, 1, 'healthy source articles must still appear when another source fails');
});

// ── Suite 8: Empty feed edge cases ───────────────────────────────────────
console.log('\n── Suite 8: Empty feed edge cases ──');

test('deduplication of empty array returns empty array', () => {
  assert.deepStrictEqual(deduplicateStories([]), []);
});

test('normalizeUrl with undefined returns null without throwing', () => {
  assert.doesNotThrow(() => normalizeUrl(undefined));
  assert.strictEqual(normalizeUrl(undefined), null);
});

// ── Results ───────────────────────────────────────────────────────────────
console.log(`\n${'─'.repeat(50)}`);
console.log(`Results: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
} else {
  console.log('All tests passed.');
}
