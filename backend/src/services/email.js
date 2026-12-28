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

const escapeHtml = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export const emailTemplates = {
  verifyEmail(name, link) {
    return {
      subject: 'Verify your Crown Drive account',
      text: 'Verify your Crown Drive account within 24 hours. Open ' + link,
      html: `<div style="background:#0d0d0d;color:#f3eee2;font:16px/1.6 Arial,sans-serif;padding:32px;max-width:540px;margin:auto">
        <div style="color:#e6cd8a;font:700 28px Georgia,serif">Crown Drive</div>
        <h1 style="font-size:23px;margin:24px 0 8px">Verify your account</h1>
        <p>Hello ${escapeHtml(name)}, confirm your email address to finish setting up your Crown Drive account.</p>
        <a href="${escapeHtml(link)}" style="display:inline-block;background:#e6cd8a;color:#080808;padding:13px 24px;border-radius:6px;text-decoration:none;font-weight:bold">Verify my account</a>
        <p style="font-size:14px;color:#d1cbbf">This link expires in 24 hours. If you did not sign up or sign in, you can ignore this message.</p>
        <p style="font-size:13px;color:#bbb">If the button does not work, open this link in your browser.</p>
        <a style="font-size:12px;color:#e6cd8a;word-break:break-all" href="${escapeHtml(link)}">${escapeHtml(link)}</a>
      </div>`,
    };
  },
  resetPassword(name, link) {
    return {
      subject: 'Reset your Crown Drive password',
      html: `<div style="font-family:Arial,sans-serif;background:#0b0b0b;color:#f5f5f5;padding:32px">
        <h2 style="color:#d4af37">Password reset</h2>
        <p>Hello ${escapeHtml(name)}, we received a request to reset your password.</p>
        <p><a href="${link}" style="background:#d4af37;color:#080808;padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:bold">Choose a new password</a></p>
        <p style="color:#999;font-size:12px">This link expires in 60 minutes.</p>
      </div>`,
    };
  },
  securityAlert(name, message) {
    return {
      subject: 'Crown Drive security alert',
      html: `<div style="font-family:Arial,sans-serif;background:#0b0b0b;color:#f5f5f5;padding:32px">
        <h2 style="color:#d4af37">Security alert</h2>
        <p>Hello ${escapeHtml(name)},</p><p>${message}</p>
      </div>`,
    };
  },
  contactConfirmation(name) {
    return {
      subject: 'We received your message — Crown Drive',
      html: `<div style="font-family:Arial,sans-serif;background:#0b0b0b;color:#f5f5f5;padding:32px">
        <h2 style="color:#d4af37">Thank you, ${escapeHtml(name)}</h2>
        <p>Our team has received your message and will reply shortly.</p>
      </div>`,
    };
  },
};
