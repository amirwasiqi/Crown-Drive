# Authentication, OAuth, MFA and sessions

## Password policy

Passwords must be 8–128 characters, contain at least one letter and one number. They are hashed with Argon2id (`memoryCost 19456`, `timeCost 2`, `parallelism 1`). Plaintext passwords are never logged or stored.

## Email + password flow

| Endpoint | Purpose |
| --- | --- |
| `POST /api/auth/register` | Create an account, send verification email |
| `POST /api/auth/login` | Authenticate; returns access token + permissions |
| `POST /api/auth/refresh` | Rotate refresh cookie, return fresh access token |
| `GET /api/auth/me` | Current user and permissions |
| `POST /api/auth/logout` | Revoke the current refresh session |
| `POST /api/auth/logout-all` | Revoke every session for the user |
| `POST /api/auth/verify-email` | Consume an email verification token |
| `POST /api/auth/resend-verification` | Re-send verification (rate limited) |
| `POST /api/auth/forgot-password` | Send a password reset link |
| `POST /api/auth/reset-password` | Set a new password with a reset token |
| `POST /api/auth/change-password` | Change password while signed in |
| `PATCH /api/auth/profile` | Update profile and notification preferences |

Login response:

```json
{
  "data": {
    "user": { "...": "..." },
    "accessToken": "jwt",
    "permissions": ["vehicles:read", "..."],
    "firstSignIn": true
  }
}
```

Accounts with MFA enabled instead receive `{ "mfaRequired": true, "ticket": "..." }`; finish with `POST /api/auth/mfa/verify`.

### Tokens and cookies

- Access token: JWT, default 15 minutes (`ACCESS_TOKEN_TTL`), stored in `localStorage.autolux_token` and sent as `Authorization: Bearer`.
- Refresh token: random opaque token stored hashed in `sessions`, delivered as the `autolux_rt` httpOnly cookie restricted to `/api/auth`. Rotation happens on every refresh.
- `REFRESH_TOKEN_TTL_DAYS` defaults to 30.

### Lockout

After **5 failed password attempts** the account is locked for **15 minutes** (`users.locked_until`) and a security email is queued. Successful login clears the counters. Responses deliberately avoid revealing whether an email exists.

### Email verification

Registration creates a single-use, expiring token; only its SHA-256 hash is stored. Verification marks `email_verified_at`. Demo accounts are pre-verified. Unverified users can sign in but features requiring a verified email are gated in the UI.

### Password reset

Tokens are single-use, hashed at rest and expire. The response is always generic to avoid account enumeration. Reset also revokes existing sessions.

## Google OAuth

1. Create an OAuth 2.0 Client ID (Web application) in Google Cloud Console.
2. Add an authorised redirect URI:
   - Local: `http://localhost:4000/api/auth/google/callback`
   - Production: `https://<backend-host>/api/auth/google/callback`
3. Set in `backend/.env`:

```env
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=http://localhost:4000/api/auth/google/callback
```

4. Restart the backend. `GET /api/auth/providers` reports whether Google is enabled and the frontend shows the Google button.
5. Clicking it opens `GET /api/auth/google`; the callback creates or links the account, sets a refresh cookie and redirects to `/auth/callback` on the frontend.

Google accounts receive `email_verified_at`. If an email/password account already exists with the same verified email, it is linked. If Google is not configured, the button is hidden and the endpoint returns a clear error.

## Multi-factor authentication (TOTP)

Compatible with Google Authenticator, Authy, 1Password, Microsoft Authenticator and any RFC 6238 TOTP app.

| Endpoint | Purpose |
| --- | --- |
| `POST /api/auth/mfa/setup` | Returns `{ secret, otpauth, qrDataUrl }` |
| `POST /api/auth/mfa/enable` | Verify a code and enable MFA; returns recovery codes |
| `POST /api/auth/mfa/disable` | Requires password + current code |
| `POST /api/auth/mfa/recovery-codes` | Regenerate codes (requires password) |
| `POST /api/auth/mfa/verify` | Complete an MFA login challenge |

Recovery codes are shown once and stored hashed. MFA can be managed from **My account → Security**.

## Sessions

- `GET /api/account/sessions` lists active sessions with device metadata and marks the current one.
- `DELETE /api/account/sessions/:id` revokes one session.
- `POST /api/auth/logout-all` signs out everywhere.

## First sign-in

The first successful authentication (password, Google, MFA completion or admin seed) is recorded once in PostgreSQL and appended to `backend/private-data/first-signins.jsonl`. See [ADMIN_SETUP.md](ADMIN_SETUP.md) for the exact mechanism and retry behaviour.

## Registration / profile validation

Zod schemas live in `backend/src/validation/auth.js`; the frontend mirrors them with React Hook Form. Emails are trimmed and lowercased. Language is limited to `en | de | fr | ar`. Avatar URLs must be valid URLs.

## Security controls

- Helmet security headers, CORS allowlist (`CORS_ORIGINS`), cookie parsing and strict JSON body limits.
- Rate limits: general API, auth, login, contact and payment buckets.
- Audit log entries for login failures, lockouts, password changes, role changes and admin actions.
- No account enumeration on login, forgot-password or resend-verification.
- The frontend never decides authorization; `permissions` from the server drive navigation, while every backend route re-checks.
