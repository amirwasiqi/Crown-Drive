import { config } from '../config/env.js';
import logger from '../utils/logger.js';

/**
 * Email delivery via Resend.
 * In mock mode nothing leaves the server: the call is logged and reported as
 * "mocked" so the UI and database flows remain fully testable without keys.
 */
export function usesResendTestDomain(sender = config.email.from) {
  return /@resend\.dev>?$/i.test(sender.trim());
}

export async function sendEmail({ to, subject, html, text, replyTo, from, tags }) {
  const sender = from || config.email.from;

  if (config.email.mode !== 'live' || !config.email.resendKey) {
    logger.info('[email:mock] Email not sent (mock mode)', { to, subject, replyTo });
    return { status: 'mocked', provider: 'resend', id: null };
  }

  const recipients = Array.isArray(to) ? to : [to];
  if (usesResendTestDomain(sender) && recipients.some(address => address.toLowerCase() !== config.email.contactReceiver.toLowerCase())) {
    return { status: 'failed', provider: 'resend', error: 'A verified sending domain is required for customer email.' };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(12000),
      headers: {
        Authorization: `Bearer ${config.email.resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: sender,
        to: recipients,
        subject,
        html,
        ...(text ? { text } : {}),
        ...(replyTo ? { reply_to: replyTo } : {}),
        ...(tags ? { tags } : {}),
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      logger.error('Resend rejected email', { status: res.status, body });
      return { status: 'failed', provider: 'resend', error: body?.message || `HTTP ${res.status}` };
    }
    return { status: 'sent', provider: 'resend', id: body.id || null };
  } catch (err) {
    logger.error('Resend request failed', { error: err.message });
    return { status: 'failed', provider: 'resend', error: err.message };
  }
}

export const emailTemplates = {
  verifyEmail(name, link) {
    return {
      subject: 'Verify your AutoLux email',
      html: `<div style="font-family:Arial,sans-serif;background:#0b0b0b;color:#f5f5f5;padding:32px">
        <h2 style="color:#d4af37">Welcome to AutoLux, ${name}</h2>
        <p>Confirm your email address to activate your account.</p>
        <p><a href="${link}" style="background:#d4af37;color:#080808;padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:bold">Verify email</a></p>
        <p style="color:#999;font-size:12px">If you did not create this account, ignore this email.</p>
      </div>`,
    };
  },
  resetPassword(name, link) {
    return {
      subject: 'Reset your AutoLux password',
      html: `<div style="font-family:Arial,sans-serif;background:#0b0b0b;color:#f5f5f5;padding:32px">
        <h2 style="color:#d4af37">Password reset</h2>
        <p>Hello ${name}, we received a request to reset your password.</p>
        <p><a href="${link}" style="background:#d4af37;color:#080808;padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:bold">Choose a new password</a></p>
        <p style="color:#999;font-size:12px">This link expires in 60 minutes.</p>
      </div>`,
    };
  },
  securityAlert(name, message) {
    return {
      subject: 'AutoLux security alert',
      html: `<div style="font-family:Arial,sans-serif;background:#0b0b0b;color:#f5f5f5;padding:32px">
        <h2 style="color:#d4af37">Security alert</h2>
        <p>Hello ${name},</p><p>${message}</p>
      </div>`,
    };
  },
  contactConfirmation(name) {
    return {
      subject: 'We received your message — AutoLux',
      html: `<div style="font-family:Arial,sans-serif;background:#0b0b0b;color:#f5f5f5;padding:32px">
        <h2 style="color:#d4af37">Thank you, ${name}</h2>
        <p>Our team has received your message and will reply shortly.</p>
      </div>`,
    };
  },
};
