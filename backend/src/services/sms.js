import { config } from '../config/env.js';
import logger from '../utils/logger.js';

/** Twilio SMS. In mock mode messages are logged and reported as "mocked". */
export async function sendSms({ to, body }) {
  if (config.sms.mode !== 'live' || !config.sms.sid || !config.sms.token) {
    logger.info('[sms:mock] SMS not sent (mock mode)', { to: String(to).slice(-4) });
    return { status: 'mocked', provider: 'twilio', id: null };
  }
  try {
    const auth = Buffer.from(`${config.sms.sid}:${config.sms.token}`).toString('base64');
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${config.sms.sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ To: to, From: config.sms.from, Body: body }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { status: 'failed', provider: 'twilio', error: data?.message || `HTTP ${res.status}` };
    return { status: 'sent', provider: 'twilio', id: data.sid || null };
  } catch (err) {
    logger.error('Twilio request failed', { error: err.message });
    return { status: 'failed', provider: 'twilio', error: err.message };
  }
}
