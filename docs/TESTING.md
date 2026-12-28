# Testing

## Automated tests

```bash
npm test                 # from the repository root
# or
cd backend && npm test
```

Stack: Vitest + Supertest against the real PostgreSQL database.

| Suite | Covers |
| --- | --- |
| `tests/rental.test.js` | Day rounding, daily/weekly/monthly pricing, extras, insurance, delivery, discounts, tax, deposits |
| `tests/validation.test.js` | Password/email/register/login/reset/profile Zod schemas |
| `tests/crypto.test.js` | Argon2id hashing/verification, token generation, SHA-256, timing-safe compare, wildcard permissions |
| `tests/api.test.js` | Health, public settings/stats, vehicle list/facets/detail/404, products, categories, branches, auth guards, validation, generic login failure |

The default suite runs 35 tests across four files.

The API test suite needs a migrated and seeded database (it asserts at least 100 vehicles and 6 branches).

## Isolated integration tests

From the repository root, run:

```bash
npm --prefix backend run test:flows
```

Use Node 22 and a local PostgreSQL database whose user can create schemas. The suite creates a randomly named schema, runs migrations and seeds demo data in it, and removes the schema and temporary uploads, sign-in records and PDFs on teardown. It does not require a super admin in the regular database.

The 13 integration tests exercise account setup, verification, MFA, session rotation, password reset, role permissions, dashboards, fleet management, rentals, sales, checkout, refunds, driver documents, exports and broadcasts. They also check the browser preflight for the guest cart header and exercise the Google callback through refresh-cookie exchange. Google token responses, Resend and Twilio requests are simulated. The suite also checks owner-only contact routing and verifies that leaving demo mode blocks seeded logins and simulated checkout. No live provider credentials are required.

## Frontend verification

```bash
cd frontend
npm run build
```

The production build was verified after the final changes (Vite, all routes compiled). A browser smoke pass covered:

- Public routes: `/`, `/rentals`, `/sales`, `/products`, vehicle/product/branch details, `/cart`, `/checkout`, `/branches`, `/about`, `/contact`, `/faq`, legal pages, 404.
- Auth: login, registration, forgot/reset, Google callback screen, first-run setup.
- Customer dashboard: overview, reservations, reservation detail, orders, order detail, vehicle orders, favorites, profile, driver, notifications, security.
- Admin: overview, users + detail, roles, vehicles + editor, transfers, drivers, reservations + detail, sales listings/enquiries/orders, products, categories, coupons, orders + detail, payments, contact, branches, settings, reports, audit, system, broadcast.
- Console: no runtime errors on the tested routes.

## Flows exercised end to end

| Flow | Result |
| --- | --- |
| Contact form → DB row → mock email → admin inbox → status update + reply | Passed |
| Cart add → cart page → checkout → mock payment → confirmation + receipt | Passed |
| Rental booking → confirmation → admin reservation detail → contract PDF route | Passed |
| Admin login with server-returned permissions | Passed |
| Settings save | Passed |
| CSV export (reservations) | Passed |
| Broadcast (in-app, customers) | Passed |
| First sign-in flush | Passed (idempotent) |
| Language switch to Arabic + RTL | Passed |
| Branch create/patch via API | Passed |

## What is *not* verified live

The automated suites do not verify these live operations:

- Resend email delivery to a real Gmail inbox
- Twilio SMS delivery
- Stripe/PayPal live charges, webhooks and refunds
- Google OAuth with real Google accounts
- Google Maps tiles with a billed key
- S3/R2 uploads

Use the provider guides and verify each live operation separately before deployment.

## Manual regression checklist

1. Register a new account; confirm the verification email (mock log or live inbox).
2. Sign in; confirm the dashboard loads and `first_signin_at` is set once.
3. Add a vehicle to favorites and a product to the cart as a guest; sign in and confirm the cart merges.
4. Book a vehicle for future dates; verify the price breakdown and confirmation.
5. Try to book the same vehicle/dates again; expect a `409` availability error.
6. Check out the cart with the mock payment; download the receipt.
7. Submit the contact form; verify the admin inbox and reply.
8. As an admin, create a vehicle, transfer it between branches, verify a driver, update a reservation status, issue a refund, export a CSV and send a broadcast.
9. Switch to Arabic; confirm RTL layout, then switch back.
10. Sign out and confirm protected routes redirect to login.

## Test data hygiene

- The default Vitest suite reads the seeded database. The separate `test:flows` command uses its own schema.
- Mock payments create realistic transactions in the demo database. Reset with `npm run seed` (idempotent) or recreate the DB before a clean demo.
- The private first-sign-in log is append-only; remove it manually only when resetting the entire demo environment.
