-- S.A.R Flowers Shop — full database structure (Cloudflare D1).
-- No passwords, no orders, no customer data in this file.
-- Flowers/bouquets/grades are seeded by the site itself on first load
-- (prices and stock left empty for the owner to enter).

DROP TABLE IF EXISTS entries;
DROP TABLE IF EXISTS entry_details;
CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name_si TEXT NOT NULL,
  name_en TEXT NOT NULL,
  name_ta TEXT NOT NULL,
  desc_si TEXT NOT NULL DEFAULT '',
  desc_en TEXT NOT NULL DEFAULT '',
  desc_ta TEXT NOT NULL DEFAULT '',
  unit_si TEXT NOT NULL DEFAULT 'මලක්',
  unit_en TEXT NOT NULL DEFAULT 'per flower',
  unit_ta TEXT NOT NULL DEFAULT 'ஒரு பூ',
  price_lkr INTEGER,
  stock INTEGER,
  stock_status TEXT NOT NULL DEFAULT 'unknown',
  image_key TEXT,
  image_blob_key TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  featured INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ref TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL DEFAULT 'order',
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  items_json TEXT NOT NULL DEFAULT '[]',
  total_lkr INTEGER,
  status TEXT NOT NULL DEFAULT 'new',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE promotions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title_si TEXT NOT NULL,
  title_en TEXT NOT NULL DEFAULT '',
  title_ta TEXT NOT NULL DEFAULT '',
  body_si TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL DEFAULT '',
  body_ta TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  blob_key TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE TABLE product_variants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  name_si TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  name_ta TEXT NOT NULL DEFAULT '',
  color_hex TEXT NOT NULL DEFAULT '#c9a227',
  price_lkr INTEGER,
  stock INTEGER,
  stock_status TEXT NOT NULL DEFAULT 'unknown',
  image_key TEXT,
  image_blob_key TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE bouquets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name_si TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  name_ta TEXT NOT NULL DEFAULT '',
  occasion_si TEXT NOT NULL DEFAULT '',
  occasion_en TEXT NOT NULL DEFAULT '',
  occasion_ta TEXT NOT NULL DEFAULT '',
  desc_si TEXT NOT NULL DEFAULT '',
  desc_en TEXT NOT NULL DEFAULT '',
  desc_ta TEXT NOT NULL DEFAULT '',
  price_lkr INTEGER,
  stock_status TEXT NOT NULL DEFAULT 'unknown',
  image_blob_key TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

ALTER TABLE products ADD COLUMN caption_si TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN caption_en TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN caption_ta TEXT NOT NULL DEFAULT '';

ALTER TABLE products ADD COLUMN grade TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN stem_length TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN wholesale_price_lkr INTEGER;
ALTER TABLE products ADD COLUMN wholesale_min_qty INTEGER;
ALTER TABLE products ADD COLUMN received_date TEXT NOT NULL DEFAULT '';
CREATE TABLE stock_movements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  delta INTEGER NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE TABLE stock_batches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_ref TEXT NOT NULL,
  product_id INTEGER NOT NULL,
  supplier TEXT NOT NULL DEFAULT '',
  qty INTEGER NOT NULL,
  unit TEXT NOT NULL DEFAULT '',
  purchase_price_lkr INTEGER,
  received_date TEXT NOT NULL DEFAULT '',
  grade TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE TABLE quality_grades (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name_si TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  name_ta TEXT NOT NULL DEFAULT '',
  desc_si TEXT NOT NULL DEFAULT '',
  desc_en TEXT NOT NULL DEFAULT '',
  desc_ta TEXT NOT NULL DEFAULT '',
  retail_price_lkr INTEGER,
  wholesale_price_lkr INTEGER,
  min_qty INTEGER,
  image_blob_key TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  whatsapp TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  customer_type TEXT NOT NULL DEFAULT 'retail',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ref TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL DEFAULT 'invoice',
  status TEXT NOT NULL DEFAULT 'draft',
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  customer_id INTEGER,
  customer_name TEXT NOT NULL DEFAULT '',
  customer_phone TEXT NOT NULL DEFAULT '',
  customer_whatsapp TEXT NOT NULL DEFAULT '',
  customer_address TEXT NOT NULL DEFAULT '',
  customer_type TEXT NOT NULL DEFAULT 'walkin',
  subtotal_cents INTEGER NOT NULL DEFAULT 0,
  line_discount_cents INTEGER NOT NULL DEFAULT 0,
  invoice_discount_cents INTEGER NOT NULL DEFAULT 0,
  delivery_cents INTEGER NOT NULL DEFAULT 0,
  packaging_cents INTEGER NOT NULL DEFAULT 0,
  other_charges_cents INTEGER NOT NULL DEFAULT 0,
  rounding_cents INTEGER NOT NULL DEFAULT 0,
  tax_cents INTEGER NOT NULL DEFAULT 0,
  grand_total_cents INTEGER NOT NULL DEFAULT 0,
  paid_cents INTEGER NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT '',
  validity_date TEXT NOT NULL DEFAULT '',
  stock_deducted INTEGER NOT NULL DEFAULT 0,
  source_quotation_id INTEGER,
  created_by TEXT NOT NULL DEFAULT 'owner',
  finalized_at INTEGER,
  cancelled_at INTEGER,
  cancel_reason TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE invoice_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id INTEGER NOT NULL,
  product_id INTEGER,
  variant_id INTEGER,
  bouquet_id INTEGER,
  batch_ref TEXT NOT NULL DEFAULT '',
  name_si TEXT NOT NULL DEFAULT '',
  name_en TEXT NOT NULL DEFAULT '',
  colour TEXT NOT NULL DEFAULT '',
  variety TEXT NOT NULL DEFAULT '',
  quality TEXT NOT NULL DEFAULT '',
  unit TEXT NOT NULL DEFAULT '',
  qty_milli INTEGER NOT NULL DEFAULT 1000,
  original_unit_price_cents INTEGER NOT NULL DEFAULT 0,
  final_unit_price_cents INTEGER NOT NULL DEFAULT 0,
  is_custom_price INTEGER NOT NULL DEFAULT 0,
  custom_reason TEXT NOT NULL DEFAULT '',
  line_discount_cents INTEGER NOT NULL DEFAULT 0,
  line_total_cents INTEGER NOT NULL DEFAULT 0,
  image_key TEXT,
  image_blob_key TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id INTEGER NOT NULL,
  ref TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL DEFAULT 'payment',
  method TEXT NOT NULL DEFAULT 'cash',
  amount_cents INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT 'owner',
  created_at INTEGER NOT NULL
);
CREATE TABLE sales_returns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id INTEGER NOT NULL,
  invoice_item_id INTEGER,
  item_name TEXT NOT NULL DEFAULT '',
  qty_milli INTEGER NOT NULL DEFAULT 1000,
  amount_cents INTEGER NOT NULL DEFAULT 0,
  reason TEXT NOT NULL DEFAULT '',
  restocked INTEGER NOT NULL DEFAULT 0,
  created_by TEXT NOT NULL DEFAULT 'owner',
  created_at INTEGER NOT NULL
);
CREATE TABLE audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity TEXT NOT NULL DEFAULT '',
  entity_id INTEGER NOT NULL DEFAULT 0,
  action TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT 'owner',
  created_at INTEGER NOT NULL
);

CREATE TABLE admin_lock (
  id INTEGER PRIMARY KEY,
  salt TEXT NOT NULL,
  hash TEXT NOT NULL,
  iterations INTEGER NOT NULL,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE admin_sessions (
  token_hash TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);


-- Admin/grower uploaded photos, kept in D1 (no R2, no card needed).
-- Each photo is split into small chunks so every row stays well
-- under D1 row-size limits.
CREATE TABLE media_files (
  id TEXT PRIMARY KEY,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE media_chunks (
  file_id TEXT NOT NULL,
  idx INTEGER NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (file_id, idx)
);
