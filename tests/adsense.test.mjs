import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { ADS_ENABLED, ADS_ORIGIN, CMP_AND_DASHBOARD_READY, adPages, categorySlotIds,
  configuredPlacements, eligiblePlacements, hasSafeAdReferrer } from '../components/ads-config.mjs';
import { hasGoogleTcfPermission } from '../components/ads-consent.mjs';

function permittedTcfData() {
  return {
    tcString: 'mock-consent-signal',
    gdprApplies: true,
    cmpStatus: 'loaded',
    eventStatus: 'tcloaded',
    vendor: { consents: { 755: true }, legitimateInterests: { 755: true } },
    purpose: {
      consents: { 1: true, 3: true, 4: true },
      legitimateInterests: { 2: true, 7: true, 9: true, 10: true },
    },
  };
}

test('production advertising switches are off and no slot IDs are shipped', () => {
  assert.equal(ADS_ENABLED, false);
  assert.equal(CMP_AND_DASHBOARD_READY, false);
  assert.ok(Object.values(categorySlotIds).every(slotId => slotId === ''));
  assert.ok(Object.values(adPages).every(page => page.placements.every(placement => placement.slotId === '')));
});

test('TCF gate distinguishes completed permission from pending, denied and invalid signals', () => {
  const granted = permittedTcfData();
  assert.equal(hasGoogleTcfPermission(granted, true), true);
  assert.equal(hasGoogleTcfPermission({ ...granted, gdprApplies: false }, true), true);
  assert.equal(hasGoogleTcfPermission({ ...granted, gdprApplies: undefined }, true), false);
  assert.equal(hasGoogleTcfPermission({ ...granted, eventStatus: 'cmpuishown' }, true), false);
  assert.equal(hasGoogleTcfPermission({ ...granted, cmpStatus: 'stub' }, true), false);
  assert.equal(hasGoogleTcfPermission({ ...granted, tcString: '' }, true), false);
  assert.equal(hasGoogleTcfPermission(granted, false), false);
  granted.vendor.consents[755] = false;
  assert.equal(hasGoogleTcfPermission(granted, true), false);
});

test('TCF gate honors publisher restrictions and personalization consent', () => {
  const granted = permittedTcfData();
  granted.publisher = { restrictions: { 2: { 755: 1 } } };
  assert.equal(hasGoogleTcfPermission(granted, true), false);
  granted.purpose.consents[2] = true;
  assert.equal(hasGoogleTcfPermission(granted, true), true);
  granted.publisher.restrictions[2][755] = 0;
  assert.equal(hasGoogleTcfPermission(granted, true), false);
  delete granted.publisher;
  granted.purpose.consents[4] = false;
  assert.equal(hasGoogleTcfPermission(granted, true), false);
});

test('verification remains intact and excluded application entry points omit the advertising module', () => {
  const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  assert.match(read('index.html'), /<meta name="google-adsense-account" content="ca-pub-5049565668536571">/);
  assert.match(read('ads.txt'), /^google\.com, pub-5049565668536571, DIRECT, f08c47fec0942fa0$/m);
  for (const path of execFileSync('git', ['ls-files', '*.html'], { encoding: 'utf8' }).trim().split('\n')) {
    assert.doesNotMatch(read(path), /ad-banner\.mjs|data-ad-privacy-choices|adsbygoogle/, path);
  }
});


test('placement overrides, individual switches and slot validation fail closed', () => {
  const [before, after] = adPages['/tutorials/mcp/mcp'].placements;
  const page = { ...adPages['/tutorials/mcp/mcp'], placements: [
    { ...before, slotId: '1' },
    { ...after, slotId: '2', enabled: false },
  ] };
  assert.deepEqual(configuredPlacements(page).map(placement => placement.id), [before.id]);
  assert.deepEqual(configuredPlacements({ ...page, enabled: false }), []);
  page.placements[0].slotId = 'not a slot';
  assert.deepEqual(configuredPlacements(page), []);
});

test('allowlist and inventory cover exact, unique reviewed files', () => {
  const inventory = readFileSync(new URL('../ADSENSE_PLACEMENT_INVENTORY.md', import.meta.url), 'utf8');
  const ids = new Set();
  for (const [route, page] of Object.entries(adPages)) {
    assert.ok(inventory.includes(ADS_ORIGIN + route + ')'), route);
    assert.ok(Object.hasOwn(categorySlotIds, page.category));
    assert.ok(page.placements.length > 0 && page.placements.length <= 2);
    assert.ok(!/^\/(?:it-academy|parents|verify|privacy|news|hennews2409|dev-news|interview-prep(?:-site)?)(?:\/|$)/.test(route));
    for (const placement of page.placements) {
      assert.ok(!ids.has(placement.id), placement.id);
      ids.add(placement.id);
    }
  }
  assert.equal(ids.size, 31);
  for (const url of ['https://lidasoftware.online/', ADS_ORIGIN + '/?secret=1', ADS_ORIGIN + '/#private',
    ADS_ORIGIN + '/parents', ADS_ORIGIN + '/it-academy/profile', ADS_ORIGIN + '/engineering?']) {
    assert.deepEqual(eligiblePlacements(new URL(url)), [], url);
  }
});

test('ad entry referrers allow public clean routes without exposing queries or private paths', () => {
  for (const value of ['', 'https://www.google.com/', ADS_ORIGIN + '/engineering', ADS_ORIGIN + '/guides']) {
    assert.equal(hasSafeAdReferrer(value), true, value);
  }
  for (const value of ['invalid', 'https://user:pass@example.org/', 'https://example.org/?q=value',
    'https://example.org/private', ADS_ORIGIN + '/parents', ADS_ORIGIN + '/hennews2409/example',
    ADS_ORIGIN + '/engineering?token=x', ADS_ORIGIN + '/engineering#states']) {
    assert.equal(hasSafeAdReferrer(value), false, value);
  }
});
