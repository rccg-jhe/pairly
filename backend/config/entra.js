const guid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isGuid = (value) => typeof value === 'string' && guid.test(value);
export const CALLBACK_PATH = '/api/auth/entra/callback';

export function entraSettings() {
  const tenantId = process.env.ENTRA_TENANT_ID?.trim().toLowerCase();
  const clientId = process.env.ENTRA_CLIENT_ID?.trim().toLowerCase();
  const secret = process.env.ENTRA_CLIENT_SECRET;
  const redirectUri = process.env.ENTRA_REDIRECT_URI?.trim();
  if (!isGuid(tenantId) || !isGuid(clientId) || !secret || !URL.canParse(redirectUri)) return null;
  const url = new URL(redirectUri);
  const local = process.env.NODE_ENV !== 'production' && url.protocol === 'http:' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !local) || url.username || url.password ||
      url.pathname !== CALLBACK_PATH || url.search || url.hash) return null;
  return { tenantId, clientId, secret, redirectUri, issuer: `https://login.microsoftonline.com/${tenantId}/v2.0` };
}
