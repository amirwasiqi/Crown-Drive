# Database setup and migrations

Crown Drive targets PostgreSQL 15+ (developed and tested on PostgreSQL 18.1). The schema lives in `backend/src/db/migrations/001_init.sql` and is applied by a small migration runner.

## Local setup

Using `psql` as a superuser:

```sql
CREATE ROLE autolux LOGIN PASSWORD 'autolux';
CREATE DATABASE autolux OWNER autolux;
GRANT ALL PRIVILEGES ON DATABASE autolux TO autolux;
```

Then set the connection string in `backend/.env`:

```env
DATABASE_URL=postgres://autolux:autolux@127.0.0.1:5432/autolux
```

Use a strong, unique password outside local development. URL-encode special characters in the password.

## Migrate

```bash
npm run migrate
# or: npm --prefix backend run migrate
```

The runner:

1. Creates a `schema_migrations` table if missing.
2. Applies any SQL file in `backend/src/db/migrations/` that has not been recorded.
3. Runs inside a transaction per migration file.

Re-running is safe. To inspect status, query:

```sql
SELECT * FROM schema_migrations ORDER BY applied_at;
```

## Seed

```bash
npm run seed
```

The seed is idempotent and creates:

- 10 roles, 44 permissions and role mappings
- 6 branches (Beverly Hills, Miami, Chicago, Las Vegas, Manhattan, Dallas)
- 100 genuine vehicle models with specifications, pricing and images
- 24 shop products and 6 product categories
- Coupons, company/rental/shop settings
- Demo accounts and sample transactions when `DEMO_MODE=true`

The seed deliberately **does not** create a Super Admin.

## First Super Admin

Use the `/setup` wizard while no Super Admin exists, or:

```bash
cd backend
ADMIN_EMAIL=owner@example.com ADMIN_PASSWORD='StrongPass1' ADMIN_NAME='Owner' npm run seed:admin
```

See [ADMIN_SETUP.md](ADMIN_SETUP.md).

## Backups

Logical backup:

```bash
pg_dump "$DATABASE_URL" --format=custom --no-owner --file autolux-$(date +%F).dump
```

Restore into an empty database:

```bash
pg_restore --clean --if-exists --no-owner --dbname "$DATABASE_URL" autolux-$(date +%F).dump
```

Encrypt backups at rest and never commit them to Git. The final delivery ZIP excludes database dumps and private customer data.

## Managed PostgreSQL (Render/RDS/Neon/Supabase)

1. Provision the instance and copy the connection string.
2. Ensure the provider requires TLS (usually `?sslmode=require`).
3. Set `DATABASE_URL` in the backend environment.
4. Run `npm run migrate` and `npm run seed` from a one-off job or shell.
5. Create the Super Admin through `/setup` once the app is online.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL is not running or is on a different port |
| `password authentication failed` | Check the role password and URL encoding |
| `database "autolux" does not exist` | Create the database or fix `DATABASE_URL` |
| Seed reports missing tables | Run `npm run migrate` first |
| Permission denied for schema public | Grant ownership or create the DB with the app role |
