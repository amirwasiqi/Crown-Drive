import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { validate } from '../middleware/validate.js';
import { contactLimiter } from '../middleware/rateLimit.js';
import { config } from '../config/env.js';
import { sendEmail, usesResendTestDomain } from '../services/email.js';
import { audit } from '../services/audit.js';
import { ApiError } from '../utils/http.js';
import logger from '../utils/logger.js';

export const contactRouter = Router();

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(120),
  email: z.string().trim().toLowerCase().email('Enter a valid email').max(180),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  subject: z.string().trim().min(3, 'Enter a subject').max(160),
  message: z.string().trim().min(10, 'Please write a little more').max(5000),
  consent: z.literal(true, { errorMap: () => ({ message: 'Please accept the privacy policy' }) }),
  website: z.string().max(0).optional().or(z.literal('')),
});

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

contactRouter.post('/', contactLimiter, validate({ body: contactSchema }), async (req, res) => {
  const { name, email, phone, subject, message } = req.body;

  const { rows } = await query(
    `INSERT INTO contact_messages (name,email,phone,subject,message,consent,status,email_status)
     VALUES ($1,$2,$3,$4,$5,true,'new','pending') RETURNING id, created_at`,
    [name, email, phone || null, subject, message],
  );
  const saved = rows[0];

  const html = `<div style="font-family:Arial,sans-serif;background:#0b0b0b;color:#f5f5f5;padding:28px">
      <h2 style="color:#d4af37;margin:0 0 12px">New Crown Drive contact message</h2>
      <p><strong>From:</strong> ${escapeHtml(name)} &lt;${escapeHtml(email)}&gt;</p>
      ${phone ? `<p><strong>Phone:</strong> ${escapeHtml(phone)}</p>` : ''}
      <p><strong>Subject:</strong> ${escapeHtml(subject)}</p>
      <hr style="border-color:#333" />
      <p style="white-space:pre-wrap">${escapeHtml(message)}</p>
      <hr style="border-color:#333" />
      <p style="color:#999;font-size:12px">Reply directly to this email to respond to the visitor.</p>
    </div>`;

  const delivery = await sendEmail({
    to: config.email.contactReceiver,
    subject: '[Crown Drive Contact] ' + subject.replace(/[\r\n]+/g, ' '),
    text: [name, email, phone, subject, message].filter(Boolean).join('\n\n'),
    html,
    replyTo: email,
    tags: [{ name: 'type', value: 'contact' }],
  });

  await query(
    `UPDATE contact_messages SET email_status = $1, meta = $2 WHERE id = $3`,
    [delivery.status, JSON.stringify({ provider: delivery.provider, providerId: delivery.id || null, error: delivery.error || null }), saved.id],
  );

  if (!usesResendTestDomain() && delivery.status === 'sent' && email !== config.email.contactReceiver.toLowerCase()) {
    await sendEmail({
      to: email,
      subject: 'We received your message — Crown Drive',
      html: `<div style="font-family:Arial,sans-serif;background:#0b0b0b;color:#f5f5f5;padding:28px">
          <h2 style="color:#d4af37">Thank you, ${escapeHtml(name)}</h2>
          <p>Our team has received your message and will reply within one business day.</p>
          <p style="color:#999;font-size:12px">Crown Drive — Drive the Extraordinary</p>
        </div>`,
    });
  }

  await audit({ action: 'contact.received', entity: 'contact_message', entityId: saved.id, meta: { emailStatus: delivery.status }, ip: req.ip });

  if (delivery.status === 'failed') {
    logger.warn('Contact email delivery failed; message stored for admin inbox', { id: saved.id, error: delivery.error });
  }

  res.status(201).json({
    data: {
      ok: true,
      id: saved.id,
      emailStatus: delivery.status,
      message: 'Thank you — your message has been received. Our team will reply shortly.',
    },
  });
});
