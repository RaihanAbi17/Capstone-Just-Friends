-- Skema database Just Friends (PostgreSQL 14+).
-- Jalankan: psql "$DATABASE_URL" -f database/schema.sql -f database/seed.sql
-- Database hanya boleh diakses lewat backend, tidak pernah langsung dari browser.
BEGIN;

CREATE TYPE order_status AS ENUM ('Baru', 'Diproses', 'Selesai', 'Dibatalkan');

-- ---------- akun admin ----------
CREATE TABLE admin_users (
  id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username      text NOT NULL UNIQUE,
  password_hash text NOT NULL,              -- hash bcrypt/argon2 dari backend, JANGAN teks asli
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- ---------- menu ----------
CREATE TABLE products (
  id           text PRIMARY KEY,            -- slug, sama dengan id di frontend: 'mangga'
  name         text NOT NULL UNIQUE,
  description  text NOT NULL DEFAULT '',
  price        integer NOT NULL CHECK (price >= 0),   -- rupiah
  image_url    text,
  tags         text[] NOT NULL DEFAULT '{}',          -- rasa: Manis, Segar, ...
  badge        text,
  accent_color text,
  is_best      boolean NOT NULL DEFAULT false,
  is_available boolean NOT NULL DEFAULT true,
  sort_order   integer NOT NULL DEFAULT 0,
  updated_at   timestamptz NOT NULL DEFAULT now()
);

-- ---------- pesanan ----------
CREATE TABLE orders (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code            text GENERATED ALWAYS AS ('JF-' || lpad(id::text, greatest(4, length(id::text)), '0')) STORED UNIQUE,
  public_token    uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE, -- untuk halaman konfirmasi (kode urut mudah ditebak)
  customer_name   text NOT NULL CHECK (char_length(btrim(customer_name)) >= 2),
  phone           text NOT NULL CHECK (phone ~ '^08[0-9]{8,12}$'), -- sudah dinormalisasi backend
  delivery_date   date NOT NULL,
  purpose         text NOT NULL,
  address         text NOT NULL DEFAULT '',
  address_note    text NOT NULL DEFAULT '',
  map_url         text,
  note            text NOT NULL DEFAULT '',
  total_amount    integer NOT NULL CHECK (total_amount >= 0),     -- dihitung backend, bukan dari browser
  status          order_status NOT NULL DEFAULT 'Baru',
  flag_dismissed  boolean NOT NULL DEFAULT false,                 -- admin menandai "aman"
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT orders_need_address_or_pin CHECK (char_length(btrim(address)) >= 5 OR map_url IS NOT NULL)
);
CREATE INDEX orders_created_at_idx ON orders (created_at DESC);
CREATE INDEX orders_status_idx     ON orders (status);
CREATE INDEX orders_phone_idx      ON orders (phone, created_at);  -- cek pesanan ganda

CREATE TABLE order_items (
  order_id     bigint NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  product_id   text   NOT NULL REFERENCES products (id),
  product_name text    NOT NULL,                       -- salinan saat dipesan,
  unit_price   integer NOT NULL CHECK (unit_price >= 0), -- agar rekap lama tidak berubah bila harga diganti
  quantity     integer NOT NULL CHECK (quantity BETWEEN 1 AND 999),
  line_total   integer GENERATED ALWAYS AS (unit_price * quantity) STORED,
  PRIMARY KEY (order_id, product_id)
);
CREATE INDEX order_items_product_idx ON order_items (product_id);

-- ---------- stan ----------
CREATE TABLE booth_status (                 -- selalu satu baris
  id         boolean PRIMARY KEY DEFAULT true CHECK (id),
  is_open    boolean NOT NULL DEFAULT false,
  name       text NOT NULL DEFAULT '',
  address    text NOT NULL DEFAULT '',
  lat        double precision CHECK (lat BETWEEN -90 AND 90),
  lng        double precision CHECK (lng BETWEEN -180 AND 180),
  maps_url   text,
  open_time  time,
  close_time time,
  note       text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE booth_schedules (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_date date NOT NULL,
  name       text NOT NULL,
  address    text NOT NULL DEFAULT '',
  time_text  text NOT NULL DEFAULT ''       -- bebas, mis. "06.00–10.00"
);
CREATE INDEX booth_schedules_date_idx ON booth_schedules (event_date);

-- ---------- informasi pre-order (satu baris) ----------
CREATE TABLE store_settings (
  id                boolean PRIMARY KEY DEFAULT true CHECK (id),
  bulk_min_text     text NOT NULL DEFAULT '',
  delivery_area     text NOT NULL DEFAULT '',
  preorder_schedule text NOT NULL DEFAULT '',
  updated_at        timestamptz NOT NULL DEFAULT now()
);

-- ---------- updated_at otomatis ----------
CREATE FUNCTION touch_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

CREATE TRIGGER products_touch BEFORE UPDATE ON products       FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER orders_touch   BEFORE UPDATE ON orders         FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER booth_touch    BEFORE UPDATE ON booth_status   FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER settings_touch BEFORE UPDATE ON store_settings FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- ---------- rekap bulanan untuk dashboard (pesanan dibatalkan tidak dihitung) ----------
CREATE VIEW monthly_variant_sales AS
SELECT date_trunc('month', o.created_at AT TIME ZONE 'Asia/Jakarta')::date AS month,
       i.product_id,
       sum(i.quantity)::int   AS bottles,
       sum(i.line_total)::int AS revenue
FROM orders o
JOIN order_items i ON i.order_id = o.id
WHERE o.status <> 'Dibatalkan'
GROUP BY 1, 2;

COMMIT;
