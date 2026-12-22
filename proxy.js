import {
  clearSessionCookie,
  readSessionToken,
  verifyAccessToken,
} from './server/parents-auth.js';

function redirectToParents(request, reason, clearSession = false) {
  const location = new URL('/parents', request.url);
  location.searchParams.set('reason', reason);

  const headers = new Headers({ Location: location.toString() });
  if (clearSession) headers.set('Set-Cookie', clearSessionCookie());

  return new Response(null, { status: 307, headers });
}

export default async function proxy(request) {
  const token = readSessionToken(request.headers.get('cookie'));
  if (!token) return redirectToParents(request, 'unauthorized');

  try {
    const valid = await verifyAccessToken(token);
    if (!valid) return redirectToParents(request, 'invalid', true);

    return undefined;
  } catch {
    return redirectToParents(request, 'unavailable', true);
  }
}
