# Architecture

## Overview

Crown Drive is a two-application monorepo:

- `frontend/` — React 18 SPA built with Vite. It talks to the API over `/api` (proxied in development, `VITE_API_URL` in production).
- `backend/` — Express 5 ESM REST API. It owns authentication, RBAC, pricing, inventory, reservations, orders, payments, notifications, PDFs and the admin surface.
- PostgreSQL is the single source of truth. The private first-sign-in JSONL file is an append-only secondary log, never served statically.

```
Browser (React SPA)
   │  JSON over HTTPS, Bearer access token
   │  httpOnly refresh cookie (path /api/auth)
   ▼
Express API ──► PostgreSQL (pg pool)
   ├── services: email (Resend), SMS (Twilio), payments (Stripe/PayPal), PDFs
   ├── storage: local disk or S3-compatible
   └── private-data/first-signins.jsonl
```

## Frontend structure

| Path | Responsibility |
| --- | --- |
| `src/App.jsx` | Authoritative route tree, protected routes and `RequirePermission` mapping |
| `src/main.jsx` | Providers (theme, settings, auth, cart, toast), i18n, Lenis |
| `src/context/` | `AuthContext` (session, permissions, `can`, `isStaff`), `CartContext`, `SettingsContext`, `ToastContext` |
| `src/components/layout/` | Navbar, Footer, Layout, CartDrawer, ScrollToTop |
| `src/components/admin/` | `AdminLayout`, `AdminPage`, `AdminCard`, `AdminDialog`, `useAdminList` |
| `src/components/dashboard/` | `DashboardLayout`, `DashPage` |
| `src/components/ui/` | DataTable, StatusChip, SmartImage, PageHero, cards, filters, dialogs |
| `src/pages/public/` | Home, rentals, sales, products, branches, about, contact, FAQ |
| `src/pages/auth/` | Login, register, forgot/reset, verify email, setup wizard, OAuth callback |
| `src/pages/dashboard/` | Customer account: overview, reservations, orders, favorites, profile, driver, notifications, security |
| `src/pages/admin/` | 25 administration screens |
| `src/i18n/` | EN / DE / FR / AR dictionaries and `applyDirection` |
| `src/lib/api.js` | Axios instance, token injection, refresh handling, `apiError` helper |

Routing is eager (no lazy chunks) for predictable navigation. `ProtectedRoute` gates authenticated pages; `RequirePermission` gates staff pages using the permissions returned at login and stored in context.

## Backend structure

| Path | Responsibility |
| --- | --- |
| `src/app.js` | Express app, security middleware, routers, error handling, `/api/health` |
| `src/server.js` | HTTP bootstrap and graceful shutdown |
| `src/config/` | Environment parsing and role/permission constants |
| `src/db/` | Connection pool, migrations, seed, Super Admin bootstrap, vehicle catalogue data |
| `src/middleware/` | `auth` (JWT + RBAC), `validate` (Zod), `rateLimit`, `upload`, `error` |
| `src/modules/` | Route modules: auth, setup, vehicles, branches, products, cart, orders, rentals, sales, contact, payments, account, admin, adminCatalog |
| `src/services/` | Business logic and integrations |
| `src/validation/` | Shared Zod schemas |

## API conventions

- All successful responses are wrapped: `{ "data": ... }`.
- Paginated lists add `meta: { total, page, limit, pages }`.
- Errors use `{ "error": { "code", "message", "details"? } }`. Validation failures return `422`.
- JSON bodies use **snake_case** for vehicle, reservation, order and admin records; auth/profile payloads use the camelCase names defined in Zod schemas.
- Admin routes are under `/api/admin/*` and require a permission per route.
- Role checks happen on the server through `requirePermission(...)`; hiding UI is only a convenience.
- Uploads: public media is served from `/uploads/public/*`; driver documents are stored in a private folder and streamed only through an authenticated route.

## Authentication and sessions

1. `POST /api/auth/login` verifies Argon2id hash and account state.
2. On success the API returns `{ user, accessToken, permissions, firstSignIn }` and sets an httpOnly refresh cookie (`autolux_rt`, path `/api/auth`).
3. The SPA stores the short-lived access token in `localStorage.autolux_token` and sends it as `Authorization: Bearer`.
4. Axios intercepts `401`, calls `/api/auth/refresh` once, then retries.
5. Refresh rotates the cookie and returns a fresh token plus current permissions.
6. Sign-out clears the cookie; "sign out everywhere" revokes all sessions.

MFA is TOTP-based (`otplib`) with recovery codes. Google OAuth is handled server-side and redirects back to `/auth/callback`.

## Data model (high level)

- `users`, `roles`, `permissions`, `role_permissions`, `sessions`, `auth_tokens`
- `branches`, `vehicles`, `vehicle_history`, `vehicle_transfers`
- `reservations`, `rental_contracts`, `driver_profiles`
- `sales_listings`, `sales_enquiries`, `sales_orders`
- `products`, `product_categories`, `carts`, `cart_items`, `orders`, `order_items`
- `payments`, `coupons`, `favorites`, `notifications`
- `contact_messages`, `customer_events`, `audit_logs`, `settings`

`vehicles.images` and `vehicles.features` are JSONB arrays. Money is stored as `numeric` and serialized as numbers. Timestamps are `timestamptz`.

## RBAC

10 roles and 44 permissions are seeded from `src/config/constants.js`. The Super Admin receives the wildcard `*`. Roles and their permission sets can be edited in **Admin → Roles**; changes invalidate the permission cache immediately. Backend ownership checks (for example, a customer can only read their own reservation) are applied in addition to role checks.

## Integrations and modes

| Integration | Mock default | Live switch |
| --- | --- | --- |
| Email (Resend) | `EMAIL_MODE=mock` | `EMAIL_MODE=live` + `RESEND_API_KEY` |
| SMS (Twilio) | `SMS_MODE=mock` | `SMS_MODE=live` + Twilio credentials |
| Payments | `PAYMENTS_MODE=mock` | `PAYMENTS_MODE=live` + Stripe/PayPal keys |
| Storage | `STORAGE_DRIVER=local` | `STORAGE_DRIVER=s3` + S3 settings |
| Google OAuth | disabled when keys empty | add client ID/secret |
| Google Maps | API key optional | `GOOGLE_MAPS_API_KEY` |

Mock mode is deterministic and safe: emails/SMS are logged, payments are confirmed server-side with a mock provider reference, and no external network call is required.
