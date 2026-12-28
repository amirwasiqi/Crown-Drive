# Rollback guide

Rollbacks should be planned before a release. Crown Drive keeps state in PostgreSQL, so application rollback and database rollback are separate concerns.

## 1. Application rollback (Vercel / Render)

1. Open the Vercel project → Deployments → select the last healthy deployment → **Promote to Production**.
2. Open Render → the `autolux-api` service → Deploys → select the previous successful deploy → **Redeploy**.
3. Verify `GET /api/health` returns `{ status: "ok", db: "up" }`.
4. Run the smoke checklist in [DEPLOYMENT.md](DEPLOYMENT.md#6-smoke-test-after-deploy).

Because the frontend and API are versioned separately, roll back both when a change crosses the contract boundary. The API keeps backward-compatible response shapes within a release.

## 2. Configuration rollback

- Keep a record of environment variables per release (values in a secret manager, not Git).
- If a provider key change breaks email/payments, restore the previous value or temporarily set `EMAIL_MODE=mock` / `PAYMENTS_MODE=mock` to keep the application usable.
- After changing `CORS_ORIGINS`, `FRONTEND_URL` or OAuth redirect URLs, restart the service and re-test login.

## 3. Database rollback

Migrations are forward-only by design. Prefer a **restore** over an ad-hoc down migration.

### Before every release

```bash
pg_dump "$DATABASE_URL" --format=custom --no-owner --file backup-pre-release.dump
```

Store the dump encrypted outside the repository (never include it in the ZIP or Git).

### Restore

1. Put the app in maintenance mode (pause the Render service or block writes).
2. Create a fresh database or drop/recreate the target schema.
3. Restore:

```bash
pg_restore --clean --if-exists --no-owner --dbname "$DATABASE_URL" backup-pre-release.dump
```

4. Point the service at the restored database if the URL changed.
5. Redeploy the matching application version.
6. Verify: login, catalogue counts (100 vehicles), a dashboard load, a test reservation and a test order.

### Data-only recovery

If only a few rows were affected (for example a bad settings update):

```bash
pg_restore --data-only --table=settings --dbname "$DATABASE_URL" backup.dump
```

Audit entries in `audit_logs` help identify when and by whom a change was made.

## 4. Media / storage rollback

- Local driver: restore the `uploads/`, `private-uploads/` and `storage/pdfs/` folders from the server backup or persistent disk snapshot.
- S3/R2: enable bucket versioning; restore objects by version or copy from the backup bucket.

## 5. Partial feature disablement

| Problem | Immediate mitigation |
| --- | --- |
| Email provider down | `EMAIL_MODE=mock` (messages still saved in DB/contact inbox) |
| Payment provider down | `PAYMENTS_MODE=mock` for demo, or hide the provider in checkout copy |
| Google OAuth misconfigured | Remove the client keys; email/password login still works |
| S3 outage | Switch to local storage only if a persistent disk is attached |
| Bad admin setting | Restore the `settings` table rows or edit via Admin → Settings |

## 6. Communication

- Notify affected staff and customers with the status page or email broadcast (Admin → Broadcast).
- Record the incident, root cause and follow-up actions.
- Rotate any credential that may have leaked during the incident.
