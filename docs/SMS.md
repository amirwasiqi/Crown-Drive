# SMS — Twilio

SMS is used for optional operational notifications (booking reminders, urgent updates and broadcast SMS when a user has opted in).

## Configuration

```env
SMS_MODE=mock              # default
TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=...
TWILIO_FROM=+1...
```

Set `SMS_MODE=live` only after all three values are present. In mock mode messages are logged and reported as `mocked`; no network request is made.

## Setup

1. Create a Twilio account and buy or verify a sender number (or Messaging Service).
2. Copy the Account SID and Auth Token from the Twilio Console.
3. Set `TWILIO_FROM` to an E.164 number (for example `+14155550100`).
4. For US destinations, complete A2P 10DLC registration; unregistered traffic is filtered by carriers.
5. Restart the backend and confirm **Admin → System** reports `sms: live`.

## Behaviour

- `backend/src/services/sms.js` exposes `sendSms({ to, body })` and returns `{ status, provider, id }`.
- Failures are caught by callers and surfaced in broadcast results; they never break the core transaction.
- Phone numbers are stored on the user profile in E.164-ish free text; validate/normalise before enabling live SMS.
- SMS is only sent to users with `notif_sms = true` and a phone number.

## Testing

Mock mode: trigger a broadcast with the SMS channel or a booking confirmation. The API returns counts and `mode.sms = "mock"`, and the backend logs the message without sending.

Live mode: send a test to your own number first, then check delivery status in the Twilio console. Monitor opt-outs and STOP replies in production.

**Status in this environment:** code-complete and mock-tested. Live delivery was not verified because no Twilio credentials were supplied.
