# Crown Drive — Premium Automotive Platform

Crown Drive is a complete automotive commerce platform built from the `Master Prompt.md` and `Features.md` specifications. It combines premium vehicle rentals, vehicle sales, an accessories shop, customer accounts, staff operations and a full administration console in one integrated application.

> **Demo environment:** every external provider (email, SMS, payments, Google OAuth, S3) runs in a safe mock mode by default. Live keys can be added later without code changes. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) and the integration guides in `docs/`.

---

## Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 5, JavaScript/JSX, MUI v6, Tailwind CSS 3, React Router 6, React Hook Form + Zod, Context API, Framer Motion, Recharts, i18next (EN/DE/FR/AR + RTL), Lenis, GSAP |
| Backend | Node.js 22, Express 5 (ESM), REST, Zod validation, Argon2id, JWT access tokens + httpOnly refresh cookies, Helmet, rate limiting |
| Database | PostgreSQL 16+ (`pg`), SQL migrations, seed data |
| Integrations | Stripe, PayPal, Resend, Twilio, Google OAuth, Google Maps, S3-compatible storage — all mappable to mock mode |

## Feature overview

- **Public website** — home, rentals catalogue, sales catalogue, products shop, product detail, branches, branch detail, about, contact, FAQ, legal pages, 404, full i18n with Arabic RTL.
- **Commerce** — guest and signed-in carts with merge-on-login, coupons, shipping, tax, mock/live payments, order receipts and PDF rental contracts.
- **Rentals** — date availability, pricing (daily/weekly/monthly), extras, insurance, delivery, deposits, booking workflow and admin reservation management.
- **Vehicle sales** — listings, enquiries, vehicle orders and staff processing.
- **Accounts** — registration, email verification, password reset, Google sign-in, MFA (TOTP + recovery codes), session management, profile and driver documents.
- **10 roles / 44 permissions** — Super Admin, Admin, Branch Manager, Fleet Manager, Sales Manager, Rental Agent, Finance, Support, Customer and a soft-deleted role. Every permission is enforced on the backend.
- **Admin console** — dashboard KPIs, users, roles, vehicles, transfers, driver verification, reservations, sales, products, categories, coupons, orders, payments, contact inbox, branches, settings, reports, audit log, system health, CSV exports and broadcasts.
- **First sign-in tracking** — the first ever sign-in is recorded in PostgreSQL and appended to the private `backend/private-data/first-signins.jsonl` log (deduplicated, retry-safe).
- **Contact form** — saved to the database and emailed to the configured Gmail inbox with the visitor as `Reply-To`.
- **Secure bootstrap** — no hardcoded Super Admin password. Use the first-run `/setup` wizard or `npm run seed:admin` with your own credentials.

## Quick start

### Prerequisites

- Node.js 20+ (tested on 22.17.1) and npm 10+
- PostgreSQL 15+ running locally (tested on 18.1)

### 1. Create the database

```sql
CREATE ROLE autolux LOGIN PASSWORD 'autolux';
CREATE DATABASE autolux OWNER autolux;
```

Or use any managed PostgreSQL instance and set `DATABASE_URL` accordingly.

### 2. Configure environment

```bash
cp .env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edit `backend/.env` and set strong `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` values. Keep `EMAIL_MODE=mock`, `SMS_MODE=mock`, `PAYMENTS_MODE=mock` for a fully offline demo.

### 3. Install, migrate and seed

```bash
npm run install:all
npm run migrate
npm run seed
```

The seed is idempotent and creates roles, permissions, 6 US branches, 100 real vehicle models, 24 shop products, categories, coupons, settings and demo accounts (when `DEMO_MODE=true`). It does **not** create a Super Admin.

### 4. Create the first Super Admin

Option A — web wizard:

1. Start the backend and frontend.
2. Open <http://localhost:5173/setup>.
3. The wizard only appears while no Super Admin exists.

Option B — CLI:

```bash
cd backend
ADMIN_EMAIL=owner@example.com ADMIN_PASSWORD='YourStrongPass1' ADMIN_NAME='Owner' npm run seed:admin
```

Omitting `ADMIN_PASSWORD` generates a one-time strong password and prints it once.

### 5. Run

```bash
npm run dev:backend    # http://localhost:4000
npm run dev:frontend   # http://localhost:5173
```

Health check: <http://localhost:4000/api/health>

### Demo accounts (only when `DEMO_MODE=true`)

| Role | Email |
| --- | --- |
| Customer | `customer@autolux.demo` |
| Administrator | `admin@autolux.demo` |
| Branch Manager | `branch@autolux.demo` |
| Fleet Manager | `fleet@autolux.demo` |
| Sales Manager | `sales@autolux.demo` |
| Rental Agent | `rental@autolux.demo` |
| Finance | `finance@autolux.demo` |
| Support | `support@autolux.demo` |
| Additional managers | `manager1@autolux.demo` … `manager6@autolux.demo` |

Password for all demo accounts: `Demo1234!`

## Repository layout

```
.
├── backend/
│   ├── src/
│   │   ├── config/        # env + constants (roles, permissions)
│   │   ├── db/            # pool, migrations, seed, seed-admin, catalogue data
│   │   ├── middleware/    # auth, RBAC, validation, uploads, rate limits, errors
│   │   ├── modules/       # REST route modules (auth, vehicles, rentals, admin, …)
│   │   ├── services/      # email, SMS, payments, PDFs, settings, permissions, sign-ins
│   │   └── utils/         # crypto, cookies, HTTP helpers, serializers
│   ├── tests/             # Vitest + Supertest suites
│   ├── private-data/      # private first-sign-in log (gitignored)
│   ├── storage/pdfs/      # generated contracts (gitignored)
│   └── uploads/           # local storage (gitignored)
├── frontend/
│   ├── src/
│   │   ├── components/    # layout, UI, admin, dashboard, home, reactbits
│   │   ├── context/       # Auth, Cart, Settings, Toast
│   │   ├── i18n/          # EN / DE / FR / AR dictionaries + RTL
│   │   ├── lib/           # API client, formatters
│   │   └── pages/         # public, auth, dashboard, admin, legal
│   └── public/
├── docs/                  # setup, deployment and integration guides
├── .github/workflows/     # CI pipeline
├── render.yaml            # Render blueprint (backend + PostgreSQL)
├── .env.example           # root reference
├── Master Prompt.md
└── Features.md
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run install:all` | Install backend and frontend dependencies |
| `npm run migrate` | Apply database migrations |
| `npm run seed` | Seed roles, catalogue, settings and demo data |
| `npm run seed:admin` | Create/promote a Super Admin from env vars |
| `npm run dev:backend` | Backend with watch mode |
| `npm run dev:frontend` | Vite dev server |
| `npm run build` | Production frontend build |
| `npm test` | Backend Vitest + Supertest suite |
| `npm start` | Production backend start |

## Documentation

| Guide | Contents |
| --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design, data model, API conventions, RBAC |
| [docs/DATABASE.md](docs/DATABASE.md) | Database creation, migrations, backups, restore |
| [docs/ADMIN_SETUP.md](docs/ADMIN_SETUP.md) | First Super Admin, roles, first sign-in log |
| [docs/AUTHENTICATION.md](docs/AUTHENTICATION.md) | JWT, Google OAuth, MFA, sessions, lockout |
| [docs/API.md](docs/API.md) | REST endpoint reference |
| [docs/EMAIL.md](docs/EMAIL.md) | Resend + Gmail contact inbox |
| [docs/PAYMENTS.md](docs/PAYMENTS.md) | Stripe, PayPal, mock mode, webhooks |
| [docs/SMS.md](docs/SMS.md) | Twilio setup |
| [docs/STORAGE.md](docs/STORAGE.md) | Local and S3-compatible storage |
| [docs/MAPS.md](docs/MAPS.md) | Google Maps |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Vercel, Render, managed PostgreSQL |
| [docs/ROLLBACK.md](docs/ROLLBACK.md) | Rollback procedure |
| [docs/TESTING.md](docs/TESTING.md) | Automated and manual test coverage |
| [docs/PHASES.md](docs/PHASES.md) | What each delivery phase contains |

## Security notes

- No secrets are committed. `.env` files, private sign-in data, uploads and generated PDFs are gitignored and excluded from the final ZIP.
- Passwords use Argon2id. Access tokens are short-lived; refresh tokens live in httpOnly, SameSite cookies and are rotated.
- RBAC is evaluated on the server for every admin/staff route, not only hidden in the UI.
- Login, registration, contact and payment endpoints are rate limited. Helmet sets hardened HTTP headers.
- The contact form and staff replies are stored, auditable and mock-emailed in demo mode.
- The Super Admin is created only through the first-run wizard or `seed:admin`; no default password exists in source.

## External integrations — honest status

All integration code paths are implemented and exercised in mock mode. Live delivery has **not** been verified against real provider accounts in this environment because no production keys were supplied. Adding valid keys and switching the corresponding `*_MODE` variable is the only step required to go live; see the per-provider guides for exact checks.

## License / demo disclaimer

Crown Drive is a demonstration platform. Vehicle imagery comes from licensed stock photography; pricing, availability, branches and customer records are seeded demo data. Replace them before any commercial use.
