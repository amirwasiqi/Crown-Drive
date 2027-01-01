import fs from 'node:fs/promises';
import path from 'node:path';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { config } from '../config/env.js';
import { randomToken } from '../utils/crypto.js';
import logger from '../utils/logger.js';

const scope = 'https://www.googleapis.com/auth/gmail.send';
const tokenPath = () => path.join(config.paths.privateData, 'gmail-sender.json');
const client = () => new OAuth2Client(config.google.clientId, config.google.clientSecret, config.google.redirectUri);
const cookie = 'crown_sender';
const cookiePath = '/api/auth/google/callback';
const lifetime = 10 * 60_000;
let pending;

function canConnect(req) {
  return !config.isProd && config.google.enabled && config.email.gmailSender &&
    process.env.CROWN_CONNECT_GMAIL === '1' &&
    ['::1', '127.0.0.1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) &&
    req.hostname === new URL(config.google.redirectUri).hostname;
}

// This one-time owner setup never adds mail permissions to ordinary Google sign-in.
export async function connectSender(req, res) {
  if (!canConnect(req)) return res.sendStatus(404);
  const oauth = client();
  const { codeVerifier, codeChallenge } = await oauth.generateCodeVerifierAsync();
  const state = 'sender.' + randomToken();
  const browser = randomToken();
  pending = { state, browser, codeVerifier, expires: Date.now() + lifetime };
  res.cookie(cookie, browser, { httpOnly: true, sameSite: 'lax', maxAge: lifetime, path: cookiePath });
  res.set('Cache-Control', 'no-store');
  return res.redirect(oauth.generateAuthUrl({
    state, access_type: 'offline', prompt: 'consent', scope: ['openid', 'email', scope],
    login_hint: config.email.gmailSender, code_challenge: codeChallenge, code_challenge_method: 'S256',
  }));
}

export async function authorizeSender(req, res) {
  res.set('Cache-Control', 'no-store').type('text');
  if (!canConnect(req) || !pending || pending.state !== req.query.state ||
      pending.browser !== req.cookies?.[cookie] || pending.expires < Date.now()) {
    return res.status(400).send('Sender setup expired. Start again from the Crown Drive setup link.');
  }
  const { codeVerifier } = pending;
  pending = undefined;
  res.clearCookie(cookie, { path: cookiePath });
  if (typeof req.query.code !== 'string') return res.status(400).send('Gmail was not connected. You can try again.');
  try {
    const oauth = client();
    const { tokens } = await oauth.getToken({ code: req.query.code, codeVerifier });
    const ticket = await oauth.verifyIdToken({ idToken: tokens.id_token, audience: config.google.clientId });
    const profile = ticket.getPayload();
    if (!profile?.email_verified || profile.email?.toLowerCase() !== config.email.gmailSender ||
        !tokens.scope?.split(' ').includes(scope) || !tokens.refresh_token) {
      return res.status(403).send('Choose the configured Crown Drive owner and allow sending email.');
    }
    await fs.mkdir(config.paths.privateData, { recursive: true });
    const file = tokenPath();
    await fs.writeFile(file + '.tmp', JSON.stringify({
      email: config.email.gmailSender, clientId: config.google.clientId, refresh: tokens.refresh_token,
    }), { mode: 0o600 });
    await fs.rename(file + '.tmp', file);
    return res.send('Crown Drive is connected to Gmail for sending verification emails. You can close this tab.');
  } catch (err) {
    logger.error('Gmail sender setup failed', { status: err.response?.status });
    return res.status(502).send('Crown Drive could not finish connecting Gmail. Please restart sender setup.');
  }
}

// Render's filesystem is ephemeral. Local consent stays in the owner-only file.
async function senderToken(email) {
  if (config.email.gmailRefreshToken) return config.email.gmailRefreshToken;
  if (config.isProd) return null;
  const stored = JSON.parse(await fs.readFile(tokenPath(), 'utf8'));
  if (stored.clientId !== config.google.clientId || stored.email !== email) return null;
  return stored.refresh;
}

export async function sendGmailAccountEmail({ to, subject, html }) {
  const email = config.email.gmailSender;
  if (!email || config.email.mode !== 'live' || !config.google.enabled) return null;
  try {
    const refresh = await senderToken(email);
    if (!refresh) return null;
    z.string().email().parse(email);
    z.string().email().parse(to);
    if (/[\r\n]/.test(email + to + subject)) throw new Error('Invalid message header');
    const oauth = client();
    oauth.setCredentials({ refresh_token: refresh });
    const mime = [
      'From: Crown Drive <' + email + '>', 'To: ' + to, 'Subject: ' + subject,
      'MIME-Version: 1.0', 'Content-Type: text/html; charset=UTF-8',
      'Content-Transfer-Encoding: base64', '',
      Buffer.from(html).toString('base64').match(/.{1,76}/g).join('\r\n'), '',
    ].join('\r\n');
    const { data } = await oauth.request({
      url: 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
      method: 'POST', timeout: 12000, retry: false,
      data: { raw: Buffer.from(mime).toString('base64url') },
    });
    if (!data.id) throw new Error('Missing message ID');
    return { status: 'sent', provider: 'gmail', id: data.id };
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    logger.error('Gmail account email delivery failed', { status: err.response?.status, reason: err.response?.data?.error?.status });
    return { status: 'failed', provider: 'gmail' };
  }
}
