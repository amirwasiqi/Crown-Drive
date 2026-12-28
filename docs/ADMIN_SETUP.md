# Admin setup and first sign-in tracking

## No hardcoded Super Admin

Crown Drive never ships a default administrator password. The first Super Admin is created in one of two audited ways.

### Option A — first-run web wizard

1. Complete `npm run migrate` and `npm run seed`.
2. Start backend and frontend.
3. Open <http://localhost:5173/setup>.
4. `GET /api/setup/status` returns `needsSetup: true` only while no active Super Admin exists.
5. Submit the wizard with your name, email and a strong password.

The endpoint is disabled as soon as a Super Admin exists, so it cannot be used to hijack an initialized installation.

### Option B — CLI

```bash
cd backend
ADMIN_EMAIL=owner@example.com ADMIN_PASSWORD='StrongPass1' ADMIN_NAME='Owner' npm run seed:admin
```

- Requires the roles to be seeded first.
- If the email already exists, it is promoted to `super_admin`, activated and its password is replaced.
- If `ADMIN_PASSWORD` is omitted, a strong random password is generated and printed **once**.
- The password is never written to source control or logs.

Change the password after the first sign-in under **My account → Security**.

## Roles

The platform seeds 10 roles:

| Role | Purpose |
| --- | --- |
| `super_admin` | Full access, including backups/system management (wildcard `*`) |
| `admin` | Everything except backup management |
| `branch_manager` | Branch fleet, staff, reservations, local reporting |
| `fleet_manager` | Vehicles, transfers, maintenance, driver verification |
| `sales_manager` | Sales listings, enquiries, vehicle orders |
| `rental_agent` | Reservations, handover, returns, customer support |
| `finance` | Payments, refunds, payouts, financial reports |
| `support` | Customers, contact inbox, notifications |
| `customer` | Own profile, bookings, orders, favorites |
| `deleted` | Soft-deleted accounts, no access |

44 granular permissions cover `users`, `roles`, `vehicles`, `transfers`, `drivers`, `reservations`, `sales`, `products`, `orders`, `payments`, `contact`, `branches`, `settings`, `reports`, `audit`, `system`, `notifications`, `exports`, `backups` and `catalog`.

Edit permissions in **Admin → Roles & permissions**. Changes are saved transactionally and the permission cache is invalidated immediately.

## Demo accounts

When `DEMO_MODE=true`, `npm run seed` creates labelled demo staff and a customer. All use `Demo1234!`. They are clearly marked "(Demo)" in the UI and must not be used in production.

Demo mode can be disabled with:

```env
DEMO_MODE=false
```

## First sign-in log

For every account, the first successful authentication is recorded exactly once:

1. `UPDATE users SET first_signin_at = now() ... WHERE id = $1 AND first_signin_at IS NULL` atomically claims the event, so concurrent logins cannot duplicate it.
2. A `customer_events` row (`event = 'first_signin'`) stores the record and a `file_synced` flag.
3. The record is appended to `backend/private-data/first-signins.jsonl` (mode `0600`).
4. If the file write fails, the event stays `file_synced = false` and is retried by **Admin → System → Flush pending first sign-ins** (`POST /api/admin/system/flush-first-signins`).

The file sits outside static hosting and inside `.gitignore`. Admins can review counts in **Admin → System** and export the data as part of the private log. The database remains the source of truth.

Record shape:

```json
{
  "userId": "uuid",
  "email": "person@example.com",
  "name": "Person Name",
  "accountCreatedAt": "2026-01-01T00:00:00.000Z",
  "firstSignInAt": "2026-01-01T00:05:00.000Z",
  "method": "email"
}
```

## Operational checks

- `/api/health` reports database status.
- **Admin → System** shows uptime, memory, counts, integration modes, file path and demo-mode flag.
- **Admin → Audit log** records user, role, catalogue, payment, export and broadcast actions.
