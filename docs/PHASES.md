# Delivery phases

Crown Drive was built breadth-first in six integrated phases. Each phase left the application runnable, and later phases extended rather than replaced earlier work.

## Phase 1 — Foundation and public website

- Vite + React + MUI v6 + Tailwind design system (black/gold premium theme).
- Global layout: navbar with mega menu, footer, cart drawer, Lenis smooth scroll, scroll restoration.
- Home page with hero, booking widget, featured fleet, categories, branches, testimonials, stats.
- Public pages: rentals catalogue, vehicle detail, sales catalogue, products shop, product detail, branches, branch detail, about, contact, FAQ, legal pages, 404.
- i18n with EN/DE/FR/AR and Arabic RTL.
- Express 5 backend skeleton, PostgreSQL connection, migrations, seed with 100 vehicles / 6 branches / 24 products, health endpoint, public settings/stats.

## Phase 2 — Authentication and account security

- Registration, login, logout, refresh rotation, email verification, password reset, change password.
- Google OAuth (server-side) with account linking.
- MFA (TOTP) with QR provisioning and recovery codes.
- Session listing/revocation and “sign out everywhere”.
- Login rate limiting, 5-attempt lockout, audit logging.
- First-run Super Admin wizard and CLI bootstrap; no hardcoded password.
- First sign-in tracking in PostgreSQL + private JSONL log with retry/flush.

## Phase 3 — Roles, permissions, vehicles and fleet

- 10 roles, 44 permissions, server-enforced RBAC and permission-aware navigation.
- Admin roles editor with immediate cache invalidation.
- Vehicle catalogue management: create/edit/archive, rental and sale modes, images, features, specs, branch assignment.
- Branch management, vehicle transfers with history and audit.
- Driver verification and private document handling.
- Admin users, team, audit and system health screens.

## Phase 4 — Rentals and reservations

- Availability search and conflict prevention with temporary holds and advisory locks.
- Pricing engine: daily/weekly/monthly rates, extras, insurance options, delivery, discounts, tax, deposit.
- Booking flow, confirmation, cancellation and extension.
- Reservation management: status workflow, inspections, payment state, contract PDF.
- Admin reservation list/detail with filters and exports.
- Sales listings, public enquiries, vehicle purchase orders and staff processing.

## Phase 5 — Customer dashboard, contact and branch operations

- Customer dashboard: overview, reservations and detail, shop orders and detail, vehicle orders, favorites, profile, driver profile/documents, notifications, security.
- Cart persistence (guest token) and merge-on-login.
- Checkout with shipping/tax/coupons and mock/live payments, receipts and payment result page.
- Contact form → DB + email to the configured Gmail inbox with visitor Reply-To; admin contact inbox with assignment, notes, status and replies.
- Branch detail pages with map fallback, hours, policies and local fleet.
- Broadcasts, notifications and CSV exports.

## Phase 6 — Commercial platform and operations

- Shop orders, coupons, categories and inventory management.
- Payments console with summary, status sync, refunds and receipts.
- Reports (revenue, expenses, branch performance) and Recharts visualisations.
- Settings for company, rental, shop, integrations and policies.
- Audit log, system health, first-sign-in flush, demo-mode controls.
- Admin dashboard KPIs, charts, recent activity, top vehicles and low-stock alerts.
- Deployment assets: env examples, Render blueprint, Vercel config, GitHub Actions, documentation set.
- Final production build, automated tests and integrated browser smoke pass.

## Final package

`CrownDrive-Final-Integrated-Phase-1-to-6.zip` contains the complete frontend, backend, migrations, seed data, tests, documentation, environment examples, CI and deployment configuration — excluding `node_modules`, real `.env` files, secrets, private data, uploads and generated artifacts.
