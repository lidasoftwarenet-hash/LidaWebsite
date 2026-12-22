import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import parentsSessionHandler from '../api/parents-session.js';
import academyProxy from '../proxy.js';
import {
  SESSION_COOKIE_NAME,
  TOKEN_VERIFICATION_URL,
} from '../server/parents-auth.js';

function verificationResponse(valid, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return { valid };
    },
  };
}

function createApiResponse() {
  return {
    body: null,
    headers: new Map(),
    statusCode: 200,
    setHeader(name, value) {
      this.headers.set(name.toLowerCase(), value);
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test('Parents access flow', async (context) => {
  const originalFetch = globalThis.fetch;

  await context.test('valid token creates an HttpOnly session and permits Academy refreshes', async () => {
    let verificationCalls = 0;
    globalThis.fetch = async (url, options) => {
      verificationCalls += 1;
      assert.equal(url, TOKEN_VERIFICATION_URL);
      assert.equal(options.method, 'POST');
      assert.deepEqual(JSON.parse(options.body), { token: 'currently-valid-token' });
      return verificationResponse(true);
    };

    const response = createApiResponse();
    await parentsSessionHandler(
      { method: 'POST', body: { token: 'currently-valid-token' } },
      response,
    );

    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.body, { valid: true, redirect: '/it-academy/' });

    const setCookie = response.headers.get('set-cookie');
    assert.match(setCookie, new RegExp(`^${SESSION_COOKIE_NAME}=`));
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /Secure/);
    assert.match(setCookie, /SameSite=Strict/);
    assert.doesNotMatch(setCookie, /currently-valid-token/);

    const cookie = setCookie.split(';', 1)[0];
    const firstRequest = new Request('https://www.lidasoftware.online/it-academy/', {
      headers: { cookie },
    });
    const refreshRequest = new Request(
      'https://www.lidasoftware.online/it-academy/chapter/modern-hardware/lesson/hw-storage-interfaces',
      { headers: { cookie } },
    );

    assert.equal(await academyProxy(firstRequest), undefined);
    assert.equal(await academyProxy(refreshRequest), undefined);
    assert.equal(verificationCalls, 3);
  });

  await context.test('invalid token is rejected and cannot create a session', async () => {
    globalThis.fetch = async () => verificationResponse(false);

    const response = createApiResponse();
    await parentsSessionHandler(
      { method: 'POST', body: { token: 'invalid-token' } },
      response,
    );

    assert.equal(response.statusCode, 401);
    assert.equal(response.body.valid, false);
    assert.match(response.headers.get('set-cookie'), /Max-Age=0/);
  });

  await context.test('direct Academy access without a session is denied', async () => {
    const response = await academyProxy(
      new Request('https://www.lidasoftware.online/it-academy/play/battle'),
    );

    assert.equal(response.status, 307);
    assert.equal(response.headers.get('location'), 'https://www.lidasoftware.online/parents?reason=unauthorized');
  });

  await context.test('forged or expired session is revalidated and denied', async () => {
    globalThis.fetch = async () => verificationResponse(false);
    const encoded = Buffer.from('no-longer-valid', 'utf8').toString('base64url');
    const response = await academyProxy(
      new Request('https://www.lidasoftware.online/it-academy/work/helpdesk', {
        headers: { cookie: `${SESSION_COOKIE_NAME}=${encoded}` },
      }),
    );

    assert.equal(response.status, 307);
    assert.equal(response.headers.get('location'), 'https://www.lidasoftware.online/parents?reason=invalid');
    assert.match(response.headers.get('set-cookie'), /Max-Age=0/);
  });

  await context.test('existing verification page and redirect remain unchanged', async () => {
    const existingVerifyPage = await readFile(new URL('../verify.html', import.meta.url), 'utf8');
    assert.match(existingVerifyPage, /lidabenzotracker\.onrender\.com\/api\/token\/verify-token/);
    assert.match(existingVerifyPage, /window\.location\.href = '\/interview-prep-site\/index\.html'/);
    assert.doesNotMatch(existingVerifyPage, /parents-session/);
  });

  await context.test('Parents page reuses the existing visual styles', async () => {
    const existingVerifyPage = await readFile(new URL('../verify.html', import.meta.url), 'utf8');
    const parentsPage = await readFile(new URL('../parents.html', import.meta.url), 'utf8');
    const existingStyles = existingVerifyPage.match(/<style>([\s\S]*?)<\/style>/)?.[1];
    const parentsStyles = parentsPage.match(/<style>([\s\S]*?)<\/style>/)?.[1];

    assert.ok(existingStyles);
    assert.equal(parentsStyles, existingStyles);
    assert.match(parentsPage, /fetch\('\/api\/parents-session'/);
    assert.match(parentsPage, /data\.redirect \|\| '\/it-academy\/'/);
  });

  globalThis.fetch = originalFetch;
});
