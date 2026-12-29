import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

const ts = (name: string) =>
  integer(name, { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date());

export const products = sqliteTable("products", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  nameSi: text("name_si").notNull(),
  nameEn: text("name_en").notNull(),
  nameTa: text("name_ta").notNull(),
  captionSi: text("caption_si").notNull().default(""),
  captionEn: text("caption_en").notNull().default(""),
  captionTa: text("caption_ta").notNull().default(""),
  descSi: text("desc_si").notNull().default(""),
  descEn: text("desc_en").notNull().default(""),
  descTa: text("desc_ta").notNull().default(""),
  unitSi: text("unit_si").notNull().default("මලක්"),
  unitEn: text("unit_en").notNull().default("per flower"),
  unitTa: text("unit_ta").notNull().default("ஒரு பூ"),
  priceLkr: integer("price_lkr"),
  grade: text("grade").notNull().default(""),
  stemLength: text("stem_length").notNull().default(""),
  wholesalePriceLkr: integer("wholesale_price_lkr"),
  wholesaleMinQty: integer("wholesale_min_qty"),
  receivedDate: text("received_date").notNull().default(""),
  stock: integer("stock"),
  stockStatus: text("stock_status", { enum: ["unknown", "in", "limited", "out"] })
    .notNull()
    .default("unknown"),
  imageKey: text("image_key"),
  imageBlobKey: text("image_blob_key"),
  active: integer("active").notNull().default(1),
  featured: integer("featured").notNull().default(0),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});

export const orders = sqliteTable("orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ref: text("ref").notNull().unique(),
  kind: text("kind", { enum: ["order", "supply", "quote"] }).notNull().default("order"),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  address: text("address").notNull().default(""),
  note: text("note").notNull().default(""),
  itemsJson: text("items_json").notNull().default("[]"),
  totalLkr: integer("total_lkr"),
  status: text("status", { enum: ["new", "confirmed", "done", "cancelled", "review", "negotiation", "accepted", "rejected", "completed", "prepared", "sent", "converted"] })
    .notNull()
    .default("new"),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});

export const promotions = sqliteTable("promotions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  titleSi: text("title_si").notNull(),
  titleEn: text("title_en").notNull().default(""),
  titleTa: text("title_ta").notNull().default(""),
  bodySi: text("body_si").notNull().default(""),
  bodyEn: text("body_en").notNull().default(""),
  bodyTa: text("body_ta").notNull().default(""),
  active: integer("active").notNull().default(1),
  createdAt: ts("created_at"),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const media = sqliteTable("media", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  blobKey: text("blob_key").notNull(),
  caption: text("caption").notNull().default(""),
  createdAt: ts("created_at"),
});

export const productVariants = sqliteTable("product_variants", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  productId: integer("product_id").notNull(),
  nameSi: text("name_si").notNull(),
  nameEn: text("name_en").notNull().default(""),
  nameTa: text("name_ta").notNull().default(""),
  colorHex: text("color_hex").notNull().default("#c9a227"),
  priceLkr: integer("price_lkr"),
  stock: integer("stock"),
  stockStatus: text("stock_status", { enum: ["unknown", "in", "limited", "out"] }).notNull().default("unknown"),
  imageKey: text("image_key"),
  imageBlobKey: text("image_blob_key"),
  active: integer("active").notNull().default(1),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});

export const bouquets = sqliteTable("bouquets", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nameSi: text("name_si").notNull(),
  nameEn: text("name_en").notNull().default(""),
  nameTa: text("name_ta").notNull().default(""),
  occasionSi: text("occasion_si").notNull().default(""),
  occasionEn: text("occasion_en").notNull().default(""),
  occasionTa: text("occasion_ta").notNull().default(""),
  descSi: text("desc_si").notNull().default(""),
  descEn: text("desc_en").notNull().default(""),
  descTa: text("desc_ta").notNull().default(""),
  priceLkr: integer("price_lkr"),
  stockStatus: text("stock_status", { enum: ["unknown", "in", "limited", "out"] }).notNull().default("unknown"),
  imageBlobKey: text("image_blob_key"),
  active: integer("active").notNull().default(1),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});

export const stockMovements = sqliteTable("stock_movements", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  productId: integer("product_id").notNull(),
  delta: integer("delta").notNull(),
  reason: text("reason").notNull().default(""),
  createdAt: ts("created_at"),
});

export const stockBatches = sqliteTable("stock_batches", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  batchRef: text("batch_ref").notNull(),
  productId: integer("product_id").notNull(),
  supplier: text("supplier").notNull().default(""),
  qty: integer("qty").notNull(),
  unit: text("unit").notNull().default(""),
  purchasePriceLkr: integer("purchase_price_lkr"),
  receivedDate: text("received_date").notNull().default(""),
  grade: text("grade").notNull().default(""),
  createdAt: ts("created_at"),
});

export const qualityGrades = sqliteTable("quality_grades", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nameSi: text("name_si").notNull(),
  nameEn: text("name_en").notNull().default(""),
  nameTa: text("name_ta").notNull().default(""),
  descSi: text("desc_si").notNull().default(""),
  descEn: text("desc_en").notNull().default(""),
  descTa: text("desc_ta").notNull().default(""),
  retailPriceLkr: integer("retail_price_lkr"),
  wholesalePriceLkr: integer("wholesale_price_lkr"),
  minQty: integer("min_qty"),
  imageBlobKey: text("image_blob_key"),
  active: integer("active").notNull().default(1),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});

export const customers = sqliteTable("customers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  phone: text("phone").notNull().default(""),
  whatsapp: text("whatsapp").notNull().default(""),
  address: text("address").notNull().default(""),
  customerType: text("customer_type", { enum: ["walkin", "retail", "wholesale", "business", "website"] }).notNull().default("retail"),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});

export const invoices = sqliteTable("invoices", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ref: text("ref").notNull().unique(),
  kind: text("kind", { enum: ["invoice", "quotation"] }).notNull().default("invoice"),
  status: text("status", { enum: ["draft", "finalized", "cancelled", "sent", "accepted", "rejected", "converted"] }).notNull().default("draft"),
  paymentStatus: text("payment_status", { enum: ["paid", "partial", "unpaid", "refunded", "cancelled"] }).notNull().default("unpaid"),
  customerId: integer("customer_id"),
  customerName: text("customer_name").notNull().default(""),
  customerPhone: text("customer_phone").notNull().default(""),
  customerWhatsapp: text("customer_whatsapp").notNull().default(""),
  customerAddress: text("customer_address").notNull().default(""),
  customerType: text("customer_type", { enum: ["walkin", "retail", "wholesale", "business", "website"] }).notNull().default("walkin"),
  subtotalCents: integer("subtotal_cents").notNull().default(0),
  lineDiscountCents: integer("line_discount_cents").notNull().default(0),
  invoiceDiscountCents: integer("invoice_discount_cents").notNull().default(0),
  deliveryCents: integer("delivery_cents").notNull().default(0),
  packagingCents: integer("packaging_cents").notNull().default(0),
  otherChargesCents: integer("other_charges_cents").notNull().default(0),
  roundingCents: integer("rounding_cents").notNull().default(0),
  taxCents: integer("tax_cents").notNull().default(0),
  grandTotalCents: integer("grand_total_cents").notNull().default(0),
  paidCents: integer("paid_cents").notNull().default(0),
  notes: text("notes").notNull().default(""),
  validityDate: text("validity_date").notNull().default(""),
  stockDeducted: integer("stock_deducted").notNull().default(0),
  sourceQuotationId: integer("source_quotation_id"),
  createdBy: text("created_by").notNull().default("owner"),
  finalizedAt: integer("finalized_at", { mode: "timestamp_ms" }),
  cancelledAt: integer("cancelled_at", { mode: "timestamp_ms" }),
  cancelReason: text("cancel_reason").notNull().default(""),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});

export const invoiceItems = sqliteTable("invoice_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  invoiceId: integer("invoice_id").notNull(),
  productId: integer("product_id"),
  variantId: integer("variant_id"),
  bouquetId: integer("bouquet_id"),
  batchRef: text("batch_ref").notNull().default(""),
  nameSi: text("name_si").notNull().default(""),
  nameEn: text("name_en").notNull().default(""),
  colour: text("colour").notNull().default(""),
  variety: text("variety").notNull().default(""),
  quality: text("quality").notNull().default(""),
  unit: text("unit").notNull().default(""),
  qtyMilli: integer("qty_milli").notNull().default(1000),
  originalUnitPriceCents: integer("original_unit_price_cents").notNull().default(0),
  finalUnitPriceCents: integer("final_unit_price_cents").notNull().default(0),
  isCustomPrice: integer("is_custom_price").notNull().default(0),
  customReason: text("custom_reason").notNull().default(""),
  lineDiscountCents: integer("line_discount_cents").notNull().default(0),
  lineTotalCents: integer("line_total_cents").notNull().default(0),
  imageKey: text("image_key"),
  imageBlobKey: text("image_blob_key"),
  createdAt: ts("created_at"),
});

export const payments = sqliteTable("payments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  invoiceId: integer("invoice_id").notNull(),
  ref: text("ref").notNull().default(""),
  kind: text("kind", { enum: ["payment", "refund"] }).notNull().default("payment"),
  method: text("method", { enum: ["cash", "bank", "card", "other"] }).notNull().default("cash"),
  amountCents: integer("amount_cents").notNull().default(0),
  note: text("note").notNull().default(""),
  createdBy: text("created_by").notNull().default("owner"),
  createdAt: ts("created_at"),
});

export const salesReturns = sqliteTable("sales_returns", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  invoiceId: integer("invoice_id").notNull(),
  invoiceItemId: integer("invoice_item_id"),
  itemName: text("item_name").notNull().default(""),
  qtyMilli: integer("qty_milli").notNull().default(1000),
  amountCents: integer("amount_cents").notNull().default(0),
  reason: text("reason").notNull().default(""),
  restocked: integer("restocked").notNull().default(0),
  createdBy: text("created_by").notNull().default("owner"),
  createdAt: ts("created_at"),
});

export const auditLogs = sqliteTable("audit_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  entity: text("entity").notNull().default(""),
  entityId: integer("entity_id").notNull().default(0),
  action: text("action").notNull().default(""),
  detail: text("detail").notNull().default(""),
  createdBy: text("created_by").notNull().default("owner"),
  createdAt: ts("created_at"),
});

// Admin password lock (owner request 2026-12-29). Only a salted PBKDF2
// hash of the password is stored — never the password itself, and this
// table is never returned to the storefront. Sessions store only the
// SHA-256 hash of the unlock token.
export const adminLock = sqliteTable("admin_lock", {
  id: integer("id").primaryKey(),
  salt: text("salt").notNull(),
  hash: text("hash").notNull(),
  iterations: integer("iterations").notNull(),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: integer("locked_until").notNull().default(0),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
});

export const adminSessions = sqliteTable("admin_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  expiresAt: integer("expires_at").notNull(),
  createdAt: ts("created_at"),
});
