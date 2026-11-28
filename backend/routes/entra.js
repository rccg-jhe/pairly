import { Router } from 'express';
import { createHash, randomBytes } from 'node:crypto';
import * as oidc from 'openid-client';
import { CALLBACK_PATH, entraSettings, isGuid } from '../config/entra.js';
import { SignInRequest } from '../models/SignInRequest.js';
import { Host } from '../models/Host.js';
import { createSession, SESSION_COOKIE, sessionCookieOptions } from '../services/presenterAuth.js';
import { readCookie } from '../utils/cookies.js';
import { cleanText } from '../utils/generate.js';

const router = Router();
const ttl = 10 * 60 * 1000;
const digest = (text) => createHash('sha256').update(text).digest('hex');
const flowCookie = (state) => `pairly_oidc_${state}`;
const options = () => ({ path: CALLBACK_PATH, httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
let discovery;

function configuration(settings) {
  if (!discovery) {
    discovery = oidc.discovery(new URL(settings.issuer), settings.clientId,
      { id_token_signed_response_alg: 'RS256' }, oidc.ClientSecretPost(settings.secret),
      { execute: [oidc.enableNonRepudiationChecks], timeout: 10 })
      .catch((err) => { discovery = undefined; throw err; });
  }
  return discovery;
}

router.use((_req, res, next) => { res.set('Referrer-Policy', 'no-referrer'); next(); });

router.get('/start', async (req, res) => {
  const settings = entraSettings();
  if (!settings) return res.redirect('/present?ssoError=unavailable');
  try {
    const config = await configuration(settings);
    const state = oidc.randomState();
    const nonce = oidc.randomNonce();
    const verifier = oidc.randomPKCECodeVerifier();
    const binding = randomBytes(32).toString('base64url');
    const requestedPath = req.query.returnTo;
    const returnTo = typeof requestedPath === 'string' && /^\/present(?:\/[a-z0-9]{4,6}(?:\/(?:display|pins))?)?$/i.test(requestedPath) ? requestedPath : '/present';
    const url = oidc.buildAuthorizationUrl(config, {
      redirect_uri: settings.redirectUri, scope: 'openid profile', response_mode: 'query',
      code_challenge: await oidc.calculatePKCECodeChallenge(verifier), code_challenge_method: 'S256',
      nonce, state, prompt: 'select_account',
    });
    await SignInRequest.create({ _id: state, browserHash: digest(binding), verifier, nonce, returnTo, expiresAt: new Date(Date.now() + ttl) });
    res.cookie(flowCookie(state), binding, { ...options(), maxAge: ttl });
    return res.redirect(url.href);
  } catch (err) {
    console.error('Entra sign-in could not start', err.code ?? err.name);
    return res.redirect('/present?ssoError=unavailable');
  }
});

router.get('/callback', async (req, res) => {
  const settings = entraSettings();
  const state = req.query.state;
  if (!settings || typeof state !== 'string' || !/^[A-Za-z0-9_-]{32,128}$/.test(state)) {
    return res.redirect('/present?ssoError=expired');
  }
  const cookie = flowCookie(state);
  const binding = readCookie(req.get('Cookie'), cookie);
  res.clearCookie(cookie, options());
  if (!binding) return res.redirect('/present?ssoError=expired');
  try {
    const flow = await SignInRequest.findOneAndDelete({ _id: state, browserHash: digest(binding), expiresAt: { $gt: new Date() } });
    if (!flow) return res.redirect('/present?ssoError=expired');
    if (req.query.error) return res.redirect('/present?ssoError=denied');
    const config = await configuration(settings);
    const callback = new URL(settings.redirectUri);
    callback.search = new URL(req.originalUrl, 'http://localhost').search;
    const result = await oidc.authorizationCodeGrant(config, callback, {
      expectedState: state, expectedNonce: flow.nonce, pkceCodeVerifier: flow.verifier, idTokenExpected: true,
    });
    const claims = result.claims();
    if (claims?.iss !== settings.issuer || claims.tid?.toLowerCase() !== settings.tenantId || !isGuid(claims.oid)) {
      return res.redirect('/present?ssoError=denied');
    }
    // Display names are editable in Entra and must never determine ownership.
    const hostKey = `entra:${settings.tenantId}:${claims.oid.toLowerCase()}`;
    const displayName = (cleanText(claims.name) || cleanText(claims.preferred_username) || 'Host').slice(0, 120);
    await Host.updateOne({ _id: hostKey }, { $set: { displayName } }, { upsert: true });
    const { token, expiresAt } = await createSession(displayName, {
      provider: 'entra', hostKey, version: `${settings.tenantId}:${settings.clientId}`,
    });
    res.cookie(SESSION_COOKIE, token, sessionCookieOptions(expiresAt));
    return res.redirect(flow.returnTo);
  } catch (err) {
    console.error('Entra sign-in could not complete', err.code ?? err.name);
    return res.redirect('/present?ssoError=denied');
  }
});

export default router;
