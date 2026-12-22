import {
  clearSessionCookie,
  createSessionCookie,
  normalizeAccessToken,
  verifyAccessToken,
} from '../server/parents-auth.js';

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');

  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ valid: false, error: 'Method not allowed' });
  }

  const token = normalizeAccessToken(request.body?.token);
  if (!token) {
    response.setHeader('Set-Cookie', clearSessionCookie());
    return response.status(400).json({ valid: false, error: 'Access token is required' });
  }

  try {
    const valid = await verifyAccessToken(token);

    if (!valid) {
      response.setHeader('Set-Cookie', clearSessionCookie());
      return response.status(401).json({ valid: false, error: 'Invalid access token' });
    }

    response.setHeader('Set-Cookie', createSessionCookie(token));
    return response.status(200).json({ valid: true, redirect: '/it-academy/' });
  } catch {
    response.setHeader('Set-Cookie', clearSessionCookie());
    return response.status(502).json({ valid: false, error: 'Verification service unavailable' });
  }
}
