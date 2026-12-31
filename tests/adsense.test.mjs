import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ADS_ENABLED, CMP_AND_DASHBOARD_READY, placements } from '../components/ads-config.mjs';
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
  assert.deepEqual(Object.values(placements).map(placement => placement.slotId), ['', '', '']);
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
  for (const path of ['it-academy/index.html', 'parents.html', 'verify.html', 'privacy/index.html',
    'dev-news.html', 'news/index.html', 'tools/jsonBeautifier/json-beautifier.html']) {
    assert.doesNotMatch(read(path), /ad-banner\.mjs|data-ad-placement|adsbygoogle/);
  }
});
