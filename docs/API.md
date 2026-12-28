# REST API reference

Base URL: `http://localhost:4000/api` in development. All responses use `{ "data": ... }`; lists add `meta`. Authenticated requests send `Authorization: Bearer <accessToken>`.

## Conventions

- Pagination: `?page=1&limit=12` (max 100). Response `meta: { total, page, limit, pages }`.
- Validation errors: `422` with `error.details` (Zod issues).
- Auth errors: `401` (missing/invalid token), `403` (permission denied).
- Not found: `404`. Conflicts (duplicate/unavailable): `409`. Rate limit: `429`.
- Admin routes require the listed permission; customers are additionally scoped to their own records.

## Health and settings

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/health` | `{ status, db, uptime }` |
| GET | `/settings/public` | Public branding, contact, shipping/tax, stats |
| GET | `/stats/public` | Fleet/branch/customer counters for the home page |
| GET | `/setup/status` | `{ needsSetup }` |
| POST | `/setup/super-admin` | One-time first Super Admin creation |

## Authentication

| Method | Path | Auth |
| --- | --- | --- |
| POST | `/auth/register` | public |
| POST | `/auth/login` | public |
| POST | `/auth/refresh` | refresh cookie |
| GET | `/auth/me` | bearer |
| POST | `/auth/logout` | cookie |
| POST | `/auth/logout-all` | bearer |
| POST | `/auth/verify-email` | public (token) |
| POST | `/auth/resend-verification` | public |
| POST | `/auth/forgot-password` | public |
| POST | `/auth/reset-password` | public (token) |
| POST | `/auth/change-password` | bearer |
| PATCH | `/auth/profile` | bearer |
| POST | `/auth/mfa/setup` · `/mfa/enable` · `/mfa/disable` · `/mfa/recovery-codes` · `/mfa/verify` | mixed |
| GET | `/auth/providers` | public — enabled login providers |
| GET | `/auth/google` · `/auth/google/callback` | OAuth |
| POST | `/auth/demo-login` | demo mode only |

## Vehicles

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/vehicles` | `mode=rent|sale|all`, `search`, `branch`, `category`, `minPrice`, `maxPrice`, `seats`, `transmission`, `fuel`, `featured`, `sort`, pagination (limit ≤ 60) |
| GET | `/vehicles/filters` | Facets for the catalogue filters |
| GET | `/vehicles/:slug` | `{ vehicle, similar, isFavorite }` |
| GET | `/vehicles/:id/availability` | `?pickup=&return=` |
| GET | `/branches` | Active branches with fleet counts |
| GET | `/branches/:slug` | `{ branch, fleet }` |

## Shop and cart

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/products` | `q`, `category`, `sort`, pagination |
| GET | `/products/categories` | Category list with counts |
| GET | `/products/:slug` | Product detail + related |
| GET | `/cart` | Cart for bearer user or `x-cart-token` guest |
| POST | `/cart/items` | `{ productId, quantity }` |
| PATCH | `/cart/items/:productId` | `{ quantity }` |
| DELETE | `/cart/items/:productId` | Remove line |
| DELETE | `/cart` | Clear cart |
| POST | `/cart/merge` | Merge guest cart into the signed-in account |

## Orders and payments

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/orders` | Create a shop order from the cart; `provider` selects mock/Stripe/PayPal |
| GET | `/orders` | Current user's orders |
| GET | `/orders/:reference` | Order detail |
| POST | `/orders/:id/cancel` | Allowed while unfulfilled |
| GET | `/payments/status/:reference` | Payment status |
| POST | `/payments/:reference/sync` | Provider reconciliation/capture |
| GET | `/payments/receipt/:reference.pdf` | PDF receipt (owner/staff) |
| POST | `/payments/:id/refund` | Staff refund (`payments:write`) |
| POST | `/webhooks/stripe` | Stripe webhook (raw body) |

## Rentals

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/rentals` | Create booking: vehicle, pickup/return branch + dates, insurance, extras, delivery |
| GET | `/rentals` | Current user's reservations |
| GET | `/rentals/:reference` | Reservation detail |
| POST | `/rentals/:id/cancel` | Cancel with policy rules |
| POST | `/rentals/:id/extend` | Request an extension |
| GET | `/rentals/:id/contract.pdf` | Rental contract PDF |

## Sales

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/sales/listings` | Published vehicle listings |
| POST | `/sales/enquiries` | Public enquiry about a listing |
| GET | `/sales/enquiries` | Signed-in user's enquiries |
| POST | `/sales/orders` | Reserve/purchase a vehicle |
| GET | `/sales/orders` | Signed-in user's vehicle orders |

## Customer account

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/account/dashboard` | Aggregated counts, recent activity |
| GET/POST/DELETE | `/account/favorites[/:vehicleId]` | Saved vehicles |
| GET | `/account/notifications` | Notifications |
| PATCH | `/account/notifications/:id/read` | Mark one read |
| POST | `/account/notifications/read-all` | Mark all read |
| DELETE | `/account/notifications/:id` | Dismiss |
| GET/PUT | `/account/driver` | Driver profile |
| POST | `/account/driver/documents` | Upload licence/ID (private) |
| GET | `/account/driver/documents/:id/file` | Stream private document |
| GET | `/account/sessions` | Active sessions |
| DELETE | `/account/sessions/:id` | Revoke a session |
| POST | `/account/avatar` | Upload avatar |

## Admin — platform

| Method | Path | Permission |
| --- | --- | --- |
| GET | `/admin/overview` | `reports:read` |
| GET | `/admin/system/health` | `system:read` |
| POST | `/admin/system/flush-first-signins` | `system:read` |
| GET | `/admin/users` · `/users/:id` | `users:read` |
| POST/PATCH/DELETE | `/admin/users[/:id]` | `users:write` |
| POST | `/admin/users/:id/reset-password` | `users:write` |
| GET | `/admin/roles` | `roles:read` |
| PUT | `/admin/roles/:role/permissions` | `roles:write` |
| GET/POST/PATCH | `/admin/branches[/:id]` | `branches:read|write` |
| GET/PUT | `/admin/settings` | `settings:read|write` |
| GET | `/admin/audit` | `audit:read` |
| GET | `/admin/reports/revenue` | `reports:read` |
| GET | `/admin/exports/:resource.csv` | `exports:manage` |
| POST | `/admin/broadcast` | `notifications:manage` |
| GET | `/admin/team` | `users:read` |

Export resources: `users`, `vehicles`, `reservations`, `orders`, `payments`, `contacts`, `sales`, `audit`.

## Admin — catalogue and operations

| Area | Paths | Permission |
| --- | --- | --- |
| Vehicles | `GET/POST /admin/vehicles`, `GET/PATCH/DELETE /admin/vehicles/:id`, `POST /:id/history` | `vehicles:*` |
| Transfers | `GET/POST /admin/transfers`, `PATCH /admin/transfers/:id` | `transfers:*` |
| Drivers | `GET /admin/drivers`, `GET /admin/drivers/:id`, `PATCH /admin/drivers/:id`, `PATCH /admin/documents/:id` | `drivers:*` |
| Reservations | `GET /admin/reservations`, `GET/PATCH /admin/reservations/:id`, `POST /:id/inspections`, `GET /:id/contract.pdf` | `reservations:*` |
| Sales | `GET/POST/PATCH /admin/sales/listings`, `GET/PATCH /admin/sales/enquiries`, `GET/PATCH /admin/sales/orders` | `sales:*` |
| Products | `GET/POST/PATCH/DELETE /admin/products`, `GET/POST/PATCH /admin/product-categories` | `products:*` |
| Coupons | `GET/POST/PATCH /admin/coupons` | `products:write` |
| Orders | `GET /admin/orders`, `GET/PATCH /admin/orders/:id` | `orders:*` |
| Payments | `GET /admin/payments` | `payments:read` |
| Contact | `GET /admin/contact`, `PATCH /admin/contact/:id` | `contact:*` |

## Contact

`POST /api/contact` — public, rate limited. Body: `name`, `email`, `phone?`, `subject`, `message`, `consent: true`. The message is saved and emailed to `CONTACT_RECEIVER_EMAIL` with the visitor as `Reply-To`.

## Error example

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Invalid email or password"
  }
}
```
