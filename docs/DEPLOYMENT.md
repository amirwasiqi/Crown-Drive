# Deployment — Vercel, Render and managed PostgreSQL

The repository ships with:

- `render.yaml` — Render blueprint for the API and a managed PostgreSQL database
- `frontend/vercel.json` — SPA build and rewrite configuration for Vercel
- `.github/workflows/ci.yml` — install, lint/test and build verification
- `.env.example`, `backend/.env.example`, `frontend/.env.example`

## 1. Database

Provision managed PostgreSQL (Render, Neon, Supabase, RDS…). Copy the connection string. TLS is typically required:

```env
DATABASE_URL=postgres://user:password@host:5432/autolux?sslmode=require
```

## 2. Backend on Render

### Blueprint

Create a new Blueprint from the repository; `render.yaml` defines:

- `autolux-api` web service (Node, `backend/`)
- `autolux-db` PostgreSQL instance
- Build: `npm ci`; start: `npm start`
- Health check: `/api/health`

Set the secret environment variables in the Render dashboard (`sync: false`):

```env
NODE_ENV=production
FRONTEND_URL=https://your-frontend.vercel.app
CORS_ORIGINS=https://your-frontend.vercel.app
DATABASE_URL=<from Render or your provider>
JWT_ACCESS_SECRET=<64+ random chars>
JWT_REFRESH_SECRET=<64+ random chars>
ACCESS_TOKEN_TTL=15m
REFRESH_TOKEN_TTL_DAYS=30

EMAIL_MODE=mock
RESEND_API_KEY=
CONTACT_RECEIVER_EMAIL=
CONTACT_FROM_EMAIL=

SMS_MODE=mock
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_FROM=

PAYMENTS_MODE=mock
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
PAYPAL_CLIENT_ID=
PAYPAL_CLIENT_SECRET=
PAYPAL_MODE=sandbox

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=https://your-api.onrender.com/api/auth/google/callback

GOOGLE_MAPS_API_KEY=
STORAGE_DRIVER=local
DEMO_MODE=false
```

### Manual alternative

- Root directory: `backend`
- Build command: `npm ci`
- Start command: `npm start`
- Health check path: `/api/health`
- Persistent disk (if using local storage): mount at `/opt/render/project/src/backend/uploads` and `private-uploads`
- Run migrations once from a shell: `npm run migrate && npm run seed`
- Create the first Super Admin via `https://your-frontend.vercel.app/setup`

> On ephemeral filesystems, `STORAGE_DRIVER=local` loses uploads on redeploy. Use S3/R2 for production media, or attach a persistent disk.

## 3. Frontend on Vercel

- Framework preset: Vite
- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variables:

```env
VITE_API_URL=https://your-api.onrender.com/api
VITE_SITE_URL=https://your-frontend.vercel.app
```

`frontend/vercel.json` rewrites all paths to `index.html` so React Router deep links work.

## 4. Cross-origin cookies

The refresh cookie is `httpOnly`, `SameSite=None` in production and `Secure`. This requires:

- HTTPS on both origins
- Backend CORS `credentials: true` with exact frontend origins in `CORS_ORIGINS`
- `FRONTEND_URL` matching the deployed site (used in emails and OAuth redirects)

If the frontend and API share a custom domain (for example `app.example.com` + `api.example.com`), keep both in `CORS_ORIGINS`. Avoid wildcard origins with credentials.

## 5. OAuth, email, payments, storage

Complete the provider-specific setup after the first deploy:

- Google OAuth redirect: `https://<api>/api/auth/google/callback`
- Resend: verify domain, add the API key, set `EMAIL_MODE=live`
- Stripe webhook: `https://<api>/api/webhooks/stripe`
- PayPal: create live REST app and webhook
- Twilio: A2P registration before live SMS
- S3/R2: set bucket, keys, CDN

## 6. Smoke test after deploy

1. `GET /api/health` → `{ status: "ok", db: "up" }`.
2. Home page loads, images and fonts resolve.
3. Register → verify email (mock log or live inbox).
4. Sign in as the Super Admin created via `/setup`.
5. Admin → System shows database up and integration modes.
6. Create a test branch/product, upload an image.
7. Add to cart → checkout → mock payment (or live test payment).
8. Submit the contact form and confirm the inbox row.
9. Confirm the private first-sign-in file exists on the server (Render shell).

## 7. GitHub Actions

`.github/workflows/ci.yml` runs on pushes and pull requests:

1. Install backend dependencies.
2. Syntax lint backend files.
3. Start a PostgreSQL service, migrate and seed.
4. Run the Vitest/Supertest suite.
5. Install frontend dependencies and run the production build.

Add repository secrets only if you later enable live integration tests. The default pipeline uses mock modes.

## 8. Scaling notes

- Set `DB_POOL_MAX` to match your database plan.
- Run multiple API instances behind Render/your load balancer; sessions live in PostgreSQL, so no sticky sessions are needed.
- Use a CDN for public media.
- Keep the private sign-in log on persistent storage or flush it to an external log sink.
- Schedule `pg_dump` backups and test restores.

## Rollback

See [ROLLBACK.md](ROLLBACK.md).
