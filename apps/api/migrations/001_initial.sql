-- Med Relief Pharmacy — initial PostgreSQL schema.
-- Money is stored in paise (INTEGER) to avoid rounding errors.

CREATE TABLE admins (
  id            BIGSERIAL PRIMARY KEY,
  email         TEXT NOT NULL,
  name          TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'owner' CHECK (role IN ('owner','staff')),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX ux_admins_email ON admins (lower(email));

CREATE TABLE admin_otp_requests (
  id          BIGSERIAL PRIMARY KEY,
  admin_id    BIGINT NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  otp_hash    TEXT NOT NULL,                 -- HMAC-SHA256, never plaintext
  expires_at  TIMESTAMPTZ NOT NULL,
  attempts    INTEGER NOT NULL DEFAULT 0,
  consumed_at TIMESTAMPTZ,
  ip_hash     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_otp_admin_created ON admin_otp_requests (admin_id, created_at DESC);

CREATE TABLE admin_sessions (
  id          BIGSERIAL PRIMARY KEY,
  admin_id    BIGINT NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ,
  user_agent  TEXT,
  ip_hash     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_sessions_admin ON admin_sessions (admin_id);

CREATE TABLE categories (
  id          BIGSERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL,
  description TEXT,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at  TIMESTAMPTZ
);
CREATE UNIQUE INDEX ux_categories_slug ON categories (slug) WHERE deleted_at IS NULL;

CREATE TABLE products (
  id                    BIGSERIAL PRIMARY KEY,
  category_id           BIGINT NOT NULL REFERENCES categories(id),
  name                  TEXT NOT NULL,
  slug                  TEXT NOT NULL,
  sku                   TEXT NOT NULL,
  short_description     TEXT,
  description           TEXT,
  mrp_paise             INTEGER NOT NULL CHECK (mrp_paise >= 0),
  selling_price_paise   INTEGER CHECK (selling_price_paise IS NULL OR selling_price_paise >= 0),
  show_price            BOOLEAN NOT NULL DEFAULT TRUE,
  stock_quantity        INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  low_stock_threshold   INTEGER NOT NULL DEFAULT 5,
  status                TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  is_visible            BOOLEAN NOT NULL DEFAULT FALSE,   -- hidden until published
  is_featured           BOOLEAN NOT NULL DEFAULT FALSE,
  requires_prescription BOOLEAN NOT NULL DEFAULT FALSE,   -- Rx / Schedule H, H1, X: never public
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at            TIMESTAMPTZ
);
CREATE UNIQUE INDEX ux_products_slug ON products (slug) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX ux_products_sku ON products (sku) WHERE deleted_at IS NULL;
CREATE INDEX ix_products_public ON products (status, is_visible, requires_prescription) WHERE deleted_at IS NULL;
CREATE INDEX ix_products_category ON products (category_id);

CREATE TABLE product_images (
  id          BIGSERIAL PRIMARY KEY,
  product_id  BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  storage_key TEXT NOT NULL,
  alt_text    TEXT,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_primary  BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_product_images_product ON product_images (product_id);

CREATE TABLE enquiries (
  id            BIGSERIAL PRIMARY KEY,
  reference     TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  mobile        TEXT NOT NULL,             -- 10 digits
  message       TEXT,
  status        TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','confirmed','cancelled')),
  consent_at    TIMESTAMPTZ NOT NULL,
  utm_source    TEXT,
  utm_medium    TEXT,
  utm_campaign  TEXT,
  landing_page  TEXT,
  referrer      TEXT,
  ip_hash       TEXT,
  fingerprint   TEXT,                      -- duplicate-submission guard
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at    TIMESTAMPTZ
);
CREATE INDEX ix_enquiries_status_created ON enquiries (status, created_at DESC);
CREATE INDEX ix_enquiries_mobile ON enquiries (mobile);
CREATE INDEX ix_enquiries_source ON enquiries (utm_source);
CREATE INDEX ix_enquiries_fingerprint ON enquiries (fingerprint, created_at);

CREATE TABLE enquiry_items (
  id               BIGSERIAL PRIMARY KEY,
  enquiry_id       BIGINT NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
  product_id       BIGINT REFERENCES products(id) ON DELETE SET NULL,
  product_name     TEXT NOT NULL,          -- snapshot
  product_sku      TEXT NOT NULL,          -- snapshot
  unit_price_paise INTEGER,                -- snapshot from DB, never from client
  quantity         INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 20)
);
CREATE INDEX ix_enquiry_items_enquiry ON enquiry_items (enquiry_id);

CREATE TABLE enquiry_notes (
  id         BIGSERIAL PRIMARY KEY,
  enquiry_id BIGINT NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
  admin_id   BIGINT REFERENCES admins(id) ON DELETE SET NULL,
  note       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_enquiry_notes_enquiry ON enquiry_notes (enquiry_id);

CREATE TABLE whatsapp_clicks (
  id           BIGSERIAL PRIMARY KEY,
  product_id   BIGINT REFERENCES products(id) ON DELETE SET NULL,
  placement    TEXT NOT NULL,
  utm_source   TEXT,
  utm_medium   TEXT,
  utm_campaign TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_wa_clicks_created ON whatsapp_clicks (created_at);

CREATE TABLE shop_settings (
  id              INTEGER PRIMARY KEY CHECK (id = 1),
  shop_name       TEXT NOT NULL,
  tagline         TEXT,
  logo_key        TEXT,
  address         TEXT,
  phone           TEXT,
  whatsapp_number TEXT,
  opening_hours   TEXT,
  instagram_url   TEXT,
  facebook_url    TEXT,
  hero_title      TEXT,
  hero_subtitle   TEXT,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE rate_limits (
  key        TEXT PRIMARY KEY,
  count      INTEGER NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX ix_rate_limits_expires ON rate_limits (expires_at);
