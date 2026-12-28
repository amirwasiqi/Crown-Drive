-- AutoLux core schema (PostgreSQL 14+)
-- Safe to run on an empty database. Uses IF NOT EXISTS so it can be re-applied
-- to a partially created schema without dropping data.

-- ---------------------------------------------------------------------------
-- Roles, permissions, users
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
  key        TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  level      INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS permissions (
  key   TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  grp   TEXT NOT NULL DEFAULT 'General'
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_key       TEXT NOT NULL REFERENCES roles(key) ON DELETE CASCADE,
  permission_key TEXT NOT NULL REFERENCES permissions(key) ON DELETE CASCADE,
  PRIMARY KEY (role_key, permission_key)
);

CREATE TABLE IF NOT EXISTS users (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email             TEXT NOT NULL,
  password_hash     TEXT,
  full_name         TEXT NOT NULL,
  phone             TEXT,
  avatar_url        TEXT,
  role_key          TEXT NOT NULL DEFAULT 'customer' REFERENCES roles(key),
  branch_id         UUID,
  status            TEXT NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active','suspended','pending','deleted')),
  email_verified_at TIMESTAMPTZ,
  auth_method       TEXT NOT NULL DEFAULT 'email' CHECK (auth_method IN ('email','google')),
  mfa_enabled       BOOLEAN NOT NULL DEFAULT false,
  failed_attempts   INTEGER NOT NULL DEFAULT 0,
  locked_until      TIMESTAMPTZ,
  language          TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en','de','fr','ar')),
  notif_email       BOOLEAN NOT NULL DEFAULT true,
  notif_sms         BOOLEAN NOT NULL DEFAULT false,
  notif_inapp       BOOLEAN NOT NULL DEFAULT true,
  marketing_opt_in  BOOLEAN NOT NULL DEFAULT false,
  first_signin_at   TIMESTAMPTZ,
  last_login_at     TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx ON users (lower(email));
CREATE INDEX IF NOT EXISTS users_role_idx ON users (role_key);
CREATE INDEX IF NOT EXISTS users_created_idx ON users (created_at DESC);

CREATE TABLE IF NOT EXISTS sessions (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_token_hash TEXT NOT NULL UNIQUE,
  user_agent         TEXT,
  ip                 TEXT,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_used_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at         TIMESTAMPTZ NOT NULL,
  revoked_at         TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);
CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions (expires_at);

CREATE TABLE IF NOT EXISTS mfa_settings (
  user_id     UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  secret      TEXT NOT NULL,
  enabled     BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  enrolled_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS recovery_codes (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  used_at   TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS recovery_codes_user_idx ON recovery_codes (user_id);

CREATE TABLE IF NOT EXISTS email_verifications (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS password_resets (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Branches
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS branches (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug             TEXT NOT NULL UNIQUE,
  name             TEXT NOT NULL,
  address          TEXT NOT NULL,
  city             TEXT NOT NULL,
  state            TEXT NOT NULL,
  zip              TEXT NOT NULL,
  phone            TEXT,
  email            TEXT,
  hours            JSONB NOT NULL DEFAULT '[]'::jsonb,
  manager_id       UUID REFERENCES users(id) ON DELETE SET NULL,
  manager_name     TEXT,
  status           TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive','coming_soon')),
  lat              DOUBLE PRECISION,
  lng              DOUBLE PRECISION,
  rental_policies  JSONB NOT NULL DEFAULT '{}'::jsonb,
  delivery_options JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_branch_fk;
ALTER TABLE users ADD CONSTRAINT users_branch_fk
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL;

-- ---------------------------------------------------------------------------
-- Vehicles & fleet
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vehicles (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug              TEXT NOT NULL UNIQUE,
  make              TEXT NOT NULL,
  model             TEXT NOT NULL,
  year              INTEGER NOT NULL,
  category          TEXT NOT NULL,
  description       TEXT,
  transmission      TEXT NOT NULL DEFAULT 'Automatic',
  fuel_type         TEXT NOT NULL DEFAULT 'Gasoline',
  seats             INTEGER NOT NULL DEFAULT 5,
  doors             INTEGER NOT NULL DEFAULT 4,
  engine            TEXT,
  horsepower        INTEGER,
  mileage           INTEGER NOT NULL DEFAULT 0,
  condition         TEXT NOT NULL DEFAULT 'new' CHECK (condition IN ('new','used','certified')),
  features          JSONB NOT NULL DEFAULT '[]'::jsonb,
  images            JSONB NOT NULL DEFAULT '[]'::jsonb,
  main_image        TEXT,
  rental_price_daily   NUMERIC(12,2),
  rental_price_weekly  NUMERIC(12,2),
  rental_price_monthly NUMERIC(12,2),
  market_price      NUMERIC(12,2),
  sale_price        NUMERIC(12,2),
  branch_id         UUID REFERENCES branches(id) ON DELETE SET NULL,
  status            TEXT NOT NULL DEFAULT 'available'
                    CHECK (status IN ('available','reserved','rented','maintenance','unavailable','for_sale','sold','archived')),
  available_for_rent BOOLEAN NOT NULL DEFAULT true,
  available_for_sale BOOLEAN NOT NULL DEFAULT false,
  is_featured       BOOLEAN NOT NULL DEFAULT false,
  rating            NUMERIC(3,2) NOT NULL DEFAULT 4.8,
  rental_count      INTEGER NOT NULL DEFAULT 0,
  views             INTEGER NOT NULL DEFAULT 0,
  vin               TEXT,
  plate             TEXT,
  search_vector     TSVECTOR GENERATED ALWAYS AS (
                      to_tsvector('english',
                        coalesce(make,'') || ' ' || coalesce(model,'') || ' ' ||
                        coalesce(category,'') || ' ' || coalesce(description,''))
                    ) STORED,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS vehicles_category_idx ON vehicles (category);
CREATE INDEX IF NOT EXISTS vehicles_branch_idx ON vehicles (branch_id);
CREATE INDEX IF NOT EXISTS vehicles_status_idx ON vehicles (status);
CREATE INDEX IF NOT EXISTS vehicles_rent_idx ON vehicles (available_for_rent, rental_price_daily);
CREATE INDEX IF NOT EXISTS vehicles_sale_idx ON vehicles (available_for_sale, sale_price);
CREATE INDEX IF NOT EXISTS vehicles_search_idx ON vehicles USING GIN (search_vector);
CREATE INDEX IF NOT EXISTS vehicles_year_idx ON vehicles (year DESC);

CREATE TABLE IF NOT EXISTS favorites (
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, vehicle_id)
);

CREATE TABLE IF NOT EXISTS vehicle_transfers (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id     UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  from_branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
  to_branch_id   UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  status         TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','approved','in_transit','completed','cancelled')),
  requested_by   UUID REFERENCES users(id) ON DELETE SET NULL,
  approved_by    UUID REFERENCES users(id) ON DELETE SET NULL,
  notes          TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at   TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS vehicle_history (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  event      TEXT NOT NULL,
  mileage    INTEGER,
  cost       NUMERIC(12,2),
  notes      TEXT,
  actor_id   UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS vehicle_history_vehicle_idx ON vehicle_history (vehicle_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- Rentals
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reservation_holds (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  user_id    UUID REFERENCES users(id) ON DELETE CASCADE,
  pickup_at  TIMESTAMPTZ NOT NULL,
  return_at  TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS holds_vehicle_idx ON reservation_holds (vehicle_id, pickup_at, return_at);

CREATE TABLE IF NOT EXISTS reservations (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference          TEXT NOT NULL UNIQUE,
  user_id            UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  vehicle_id         UUID NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
  pickup_branch_id   UUID REFERENCES branches(id) ON DELETE SET NULL,
  return_branch_id   UUID REFERENCES branches(id) ON DELETE SET NULL,
  pickup_at          TIMESTAMPTZ NOT NULL,
  return_at          TIMESTAMPTZ NOT NULL,
  days               INTEGER NOT NULL DEFAULT 1,
  status             TEXT NOT NULL DEFAULT 'requested'
                     CHECK (status IN ('requested','pending_verification','awaiting_payment','confirmed','ready_for_pickup','active','return_inspection','completed','cancelled','rejected','no_show')),
  pricing            JSONB NOT NULL DEFAULT '{}'::jsonb,
  subtotal           NUMERIC(12,2) NOT NULL DEFAULT 0,
  extras_total       NUMERIC(12,2) NOT NULL DEFAULT 0,
  insurance_total    NUMERIC(12,2) NOT NULL DEFAULT 0,
  delivery_fee       NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount           NUMERIC(12,2) NOT NULL DEFAULT 0,
  tax                NUMERIC(12,2) NOT NULL DEFAULT 0,
  total              NUMERIC(12,2) NOT NULL DEFAULT 0,
  deposit            NUMERIC(12,2) NOT NULL DEFAULT 0,
  amount_paid        NUMERIC(12,2) NOT NULL DEFAULT 0,
  balance_due        NUMERIC(12,2) NOT NULL DEFAULT 0,
  delivery_type      TEXT NOT NULL DEFAULT 'branch' CHECK (delivery_type IN ('branch','delivery')),
  delivery_address   JSONB,
  driver             JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes              TEXT,
  admin_notes        TEXT,
  cancellation_reason TEXT,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT reservations_dates_chk CHECK (return_at > pickup_at)
);
CREATE INDEX IF NOT EXISTS reservations_vehicle_idx ON reservations (vehicle_id, pickup_at, return_at);
CREATE INDEX IF NOT EXISTS reservations_user_idx ON reservations (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS reservations_status_idx ON reservations (status);

CREATE TABLE IF NOT EXISTS rental_contracts (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id UUID NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  number         TEXT NOT NULL UNIQUE,
  terms_version  TEXT NOT NULL DEFAULT 'v1',
  accepted_at    TIMESTAMPTZ,
  pdf_path       TEXT,
  status         TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','signed','void')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS rental_inspections (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id UUID NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  type           TEXT NOT NULL CHECK (type IN ('pickup','return')),
  mileage        INTEGER,
  fuel_level     INTEGER CHECK (fuel_level BETWEEN 0 AND 100),
  damage         JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes          TEXT,
  inspector_id   UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS drivers (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  license_number     TEXT,
  license_region     TEXT,
  license_expires_at DATE,
  date_of_birth      DATE,
  address            JSONB,
  status             TEXT NOT NULL DEFAULT 'unverified' CHECK (status IN ('unverified','pending','verified','rejected')),
  verified_at        TIMESTAMPTZ,
  verified_by        UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS drivers_user_idx ON drivers (user_id);

CREATE TABLE IF NOT EXISTS driver_documents (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id   UUID NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  type        TEXT NOT NULL,
  file_path   TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Sales
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sales_listings (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id   UUID NOT NULL UNIQUE REFERENCES vehicles(id) ON DELETE CASCADE,
  price        NUMERIC(12,2) NOT NULL,
  market_price NUMERIC(12,2),
  condition    TEXT NOT NULL DEFAULT 'new',
  status       TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','reserved','sold','archived')),
  description  TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sales_enquiries (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
  vehicle_id  UUID REFERENCES vehicles(id) ON DELETE SET NULL,
  name        TEXT NOT NULL,
  email       TEXT NOT NULL,
  phone       TEXT,
  message     TEXT,
  status      TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','qualified','closed','lost')),
  assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
  response    TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sales_orders (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference       TEXT NOT NULL UNIQUE,
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  vehicle_id      UUID NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
  amount          NUMERIC(12,2) NOT NULL,
  deposit         NUMERIC(12,2) NOT NULL DEFAULT 0,
  balance_due     NUMERIC(12,2) NOT NULL DEFAULT 0,
  status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','deposit_paid','paid','ready_for_pickup','delivered','completed','cancelled')),
  payment_status  TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','deposit','paid','refunded')),
  delivery_type   TEXT NOT NULL DEFAULT 'branch' CHECK (delivery_type IN ('branch','delivery')),
  branch_id       UUID REFERENCES branches(id) ON DELETE SET NULL,
  delivery_address JSONB,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Products / shop
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS product_categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  description TEXT,
  image       TEXT,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug             TEXT NOT NULL UNIQUE,
  name             TEXT NOT NULL,
  sku              TEXT UNIQUE,
  category_id      UUID REFERENCES product_categories(id) ON DELETE SET NULL,
  description      TEXT,
  price            NUMERIC(12,2) NOT NULL,
  compare_at_price NUMERIC(12,2),
  stock            INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  images           JSONB NOT NULL DEFAULT '[]'::jsonb,
  specs            JSONB NOT NULL DEFAULT '{}'::jsonb,
  featured         BOOLEAN NOT NULL DEFAULT false,
  status           TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','draft','archived')),
  rating           NUMERIC(3,2) NOT NULL DEFAULT 4.7,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS products_category_idx ON products (category_id);
CREATE INDEX IF NOT EXISTS products_featured_idx ON products (featured) WHERE status = 'active';

CREATE TABLE IF NOT EXISTS coupons (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code         TEXT NOT NULL UNIQUE,
  type         TEXT NOT NULL CHECK (type IN ('percent','fixed')),
  value        NUMERIC(12,2) NOT NULL,
  min_subtotal NUMERIC(12,2) NOT NULL DEFAULT 0,
  expires_at   TIMESTAMPTZ,
  usage_limit  INTEGER,
  used_count   INTEGER NOT NULL DEFAULT 0,
  active       BOOLEAN NOT NULL DEFAULT true,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS carts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
  guest_token TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS carts_user_idx ON carts (user_id) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS carts_guest_idx ON carts (guest_token) WHERE guest_token IS NOT NULL;

CREATE TABLE IF NOT EXISTS cart_items (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id    UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  qty        INTEGER NOT NULL CHECK (qty > 0),
  unit_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (cart_id, product_id)
);

CREATE TABLE IF NOT EXISTS product_orders (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference        TEXT NOT NULL UNIQUE,
  user_id          UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  subtotal         NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount         NUMERIC(12,2) NOT NULL DEFAULT 0,
  shipping_fee     NUMERIC(12,2) NOT NULL DEFAULT 0,
  tax              NUMERIC(12,2) NOT NULL DEFAULT 0,
  total            NUMERIC(12,2) NOT NULL DEFAULT 0,
  status           TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','processing','shipped','ready_for_pickup','completed','cancelled','refunded')),
  payment_status   TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','paid','refunded')),
  delivery_type    TEXT NOT NULL DEFAULT 'shipping' CHECK (delivery_type IN ('shipping','pickup')),
  shipping_address JSONB,
  branch_id        UUID REFERENCES branches(id) ON DELETE SET NULL,
  coupon_code      TEXT,
  tracking_number  TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS product_orders_user_idx ON product_orders (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id   UUID NOT NULL REFERENCES product_orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  name       TEXT NOT NULL,
  unit_price NUMERIC(12,2) NOT NULL,
  qty        INTEGER NOT NULL,
  total      NUMERIC(12,2) NOT NULL
);

-- ---------------------------------------------------------------------------
-- Payments & finance
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference       TEXT NOT NULL UNIQUE,
  user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
  provider        TEXT NOT NULL CHECK (provider IN ('stripe','paypal','mock','manual')),
  provider_ref    TEXT,
  amount          NUMERIC(12,2) NOT NULL,
  currency        TEXT NOT NULL DEFAULT 'USD',
  status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','requires_action','paid','failed','cancelled','refunded','partially_refunded')),
  purpose         TEXT NOT NULL DEFAULT 'other',
  related_type    TEXT,
  related_id      UUID,
  idempotency_key TEXT,
  meta            JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS payments_user_idx ON payments (user_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS payments_idem_idx ON payments (idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS payments_provider_ref_idx ON payments (provider, provider_ref) WHERE provider_ref IS NOT NULL;

CREATE TABLE IF NOT EXISTS refunds (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id    UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  amount        NUMERIC(12,2) NOT NULL,
  reason        TEXT,
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','succeeded','failed')),
  provider_ref  TEXT,
  requested_by  UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS financial_transactions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type       TEXT NOT NULL CHECK (type IN ('income','expense','deposit','refund','tax','payout')),
  amount     NUMERIC(12,2) NOT NULL,
  currency   TEXT NOT NULL DEFAULT 'USD',
  reference  TEXT,
  branch_id  UUID REFERENCES branches(id) ON DELETE SET NULL,
  meta       JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS fin_tx_type_idx ON financial_transactions (type, created_at DESC);

-- ---------------------------------------------------------------------------
-- Communication, notifications, audit
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contact_messages (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL,
  email        TEXT NOT NULL,
  phone        TEXT,
  subject      TEXT NOT NULL,
  message      TEXT NOT NULL,
  consent      BOOLEAN NOT NULL DEFAULT false,
  status       TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','read','assigned','replied','archived')),
  assigned_to  UUID REFERENCES users(id) ON DELETE SET NULL,
  response     TEXT,
  email_status TEXT NOT NULL DEFAULT 'pending',
  meta         JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS contact_status_idx ON contact_messages (status, created_at DESC);

CREATE TABLE IF NOT EXISTS notifications (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       TEXT NOT NULL,
  title      TEXT NOT NULL,
  body       TEXT,
  meta       JSONB,
  read_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notifications_user_idx ON notifications (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS audit_logs (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id   UUID REFERENCES users(id) ON DELETE SET NULL,
  action     TEXT NOT NULL,
  entity     TEXT,
  entity_id  TEXT,
  meta       JSONB,
  ip         TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_created_idx ON audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS audit_actor_idx ON audit_logs (actor_id, created_at DESC);

CREATE TABLE IF NOT EXISTS customer_events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
  event       TEXT NOT NULL,
  meta        JSONB,
  file_synced BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS customer_events_user_idx ON customer_events (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS company_settings (
  key        TEXT PRIMARY KEY,
  value      JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['users','branches','vehicles','reservations','sales_listings','sales_orders','products','product_orders','payments','carts']
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I_updated_at ON %I', t, t);
    EXECUTE format('CREATE TRIGGER %I_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t, t);
  END LOOP;
END $$;
