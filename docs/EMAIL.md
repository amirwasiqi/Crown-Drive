# Email — Resend and the contact inbox

Crown Drive sends transactional email through [Resend](https://resend.com). In mock mode nothing leaves the server; messages are logged and marked `mocked` so every flow remains testable.

## Modes

```env
EMAIL_MODE=mock          # default: log only, no network call
# EMAIL_MODE=live
RESEND_API_KEY=
CONTACT_RECEIVER_EMAIL=your.inbox@gmail.com
CONTACT_FROM_EMAIL=Crown Drive <no-reply@yourdomain.com>
```

`EMAIL_MODE=live` requires a valid `RESEND_API_KEY`. If the key is missing, the service stays in mock behaviour and logs a warning.

## Messages sent

- Welcome / email verification
- Password reset
- Security alerts (new sign-in, account locked, password changed)
- Contact form notification to the team inbox
- Contact acknowledgement to the visitor (when configured)
- Staff replies from the contact inbox
- Order and reservation confirmations
- Payment receipts
- Broadcast emails (optional channel)

All templates live in `backend/src/services/email.js`.

## Contact form pipeline

1. Visitor submits the public form (`POST /api/contact`), rate limited to 6 submissions per hour per IP.
2. The message is **saved to PostgreSQL** (`contact_messages`) first.
3. An email is sent to `CONTACT_RECEIVER_EMAIL` with:
   - `Reply-To` set to the visitor's email address
   - subject prefixed with the enquiry type
   - plain-text and HTML bodies
4. `email_status` is stored as `mocked`, `sent` or `failed`.
5. Admins see the message in **Admin → Contact inbox**, can assign an owner, add internal notes, change status (`new`, `read`, `assigned`, `replied`, `archived`) and send a reply.
6. A reply can optionally be emailed to the visitor; the outbound message uses the team inbox as reply-to.

If the email provider fails, the message is still saved and visible in the inbox; the failure is recorded for retry/inspection.

## Gmail inbox setup

For owner-only delivery, set `CONTACT_FROM_EMAIL="Crown Drive <onboarding@resend.dev>"` and use the Resend account email for `CONTACT_RECEIVER_EMAIL`. With `EMAIL_MODE=live` the contact form sends a real notification to the owner. Reply in Gmail to address the visitor directly. The application skips automatic acknowledgements and disables customer replies from the admin inbox with this sender. Customer verification, password resets and other outgoing mail to third parties require a verified domain.

1. Create or choose the Gmail inbox that should receive enquiries (for example `autolux.contact@gmail.com`).
2. Verify your sending domain in Resend (DNS records: SPF, DKIM, DMARC). For trials you may use Resend's onboarding domain, but production should use your own domain.
3. Set `CONTACT_RECEIVER_EMAIL` to the Gmail address and `CONTACT_FROM_EMAIL` to a verified sender on your domain.
4. Switch `EMAIL_MODE=live` and restart.
5. Submit a test enquiry and confirm:
   - row in `contact_messages`
   - email arrives in Gmail
   - pressing Reply addresses the visitor, not the sender
   - admin inbox shows `email_status = sent`

## Testing in mock mode

```bash
curl -X POST http://localhost:4000/api/contact \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","subject":"Rental enquiry","message":"Testing the contact pipeline.","consent":true}'
```

Expected: `201`, a database row with `email_status = mocked`, and a backend log line `[email:mock] Email not sent`.

## Deliverability notes

- Use a dedicated subdomain such as `mail.yourdomain.com` for sending.
- Keep `Reply-To` as the visitor address; never spoof the From address.
- Monitor Resend bounce/complaint webhooks in production.
- Do not send broadcast email to purchased lists; the platform only emails registered users who opted in.
