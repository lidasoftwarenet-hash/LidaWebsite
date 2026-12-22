export const TOKEN_VERIFICATION_URL = 'https://lidabenzotracker.onrender.com/api/token/verify-token';
export const SESSION_COOKIE_NAME = '__Host-lida_parents_session';
export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

export function normalizeAccessToken(value) {
  if (typeof value !== 'string') return null;

  const token = value.trim();
  if (!token || token.length > 4096) return null;

  return token;
}

export async function verifyAccessToken(value, fetchImpl = fetch) {
  const token = normalizeAccessToken(value);
  if (!token) return false;

  const response = await fetchImpl(TOKEN_VERIFICATION_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Token verification service returned ${response.status}`);
  }

  const result = await response.json();
  return result?.valid === true;
}

export function createSessionCookie(token) {
  const normalizedToken = normalizeAccessToken(token);
  if (!normalizedToken) throw new Error('Cannot create a session without a token');

  const value = Buffer.from(normalizedToken, 'utf8').toString('base64url');
  return `${SESSION_COOKIE_NAME}=${value}; Path=/; Max-Age=${SESSION_MAX_AGE_SECONDS}; HttpOnly; Secure; SameSite=Strict`;
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
}

export function readSessionToken(cookieHeader) {
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(';');
  for (const cookie of cookies) {
    const separator = cookie.indexOf('=');
    if (separator === -1) continue;

    const name = cookie.slice(0, separator).trim();
    if (name !== SESSION_COOKIE_NAME) continue;

    const value = cookie.slice(separator + 1).trim();
    if (!value) return null;

    try {
      return normalizeAccessToken(Buffer.from(value, 'base64url').toString('utf8'));
    } catch {
      return null;
    }
  }

  return null;
}
