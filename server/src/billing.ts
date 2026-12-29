import { defineAction, z, type Ctx } from "./runtime";
import { asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";
import { adminTokenField, requireAdmin } from "./adminLock";

export const BILLING_DEFAULTS: Record<string, string> = {
  billingBusinessName: "S.A.R FLOWERS SHOP",
  billingTagline: "Fresh Flower Buying & Selling",
  billingAddress: "No. 13, Erabadda Road, Kappetipola, Sri Lanka.",
  billingPhone1: "071 413 8877",
  billingPhone2: "072 350 1073",
  billingWhatsapp: "+94 71 946 2424",
  billingPrefix: "SAR-INV",
  billingQuotationPrefix: "SAR-QUO",
  billingCurrency: "LKR",
  billingFooter: "ස්තූතියි! Thank you for your business.",
  billingNote: "",
  billingLanguage: "si",
  billingThermalWidth: "80",
  billingTaxName: "",
  billingTaxPercent: "",
  billingDefaultPayment: "cash",
};

export function validSlPhone(raw: string): boolean {
  const d = raw.replace(/[\s()-]/g, "");
  return /^(\+94|94|0)[1-9]\d{8}$/.test(d);
}

async function loadBillingSettings(ctx: Ctx): Promise<Record<string, string>> {
  const rows = await ctx.db<typeof schema>().select().from(schema.settings);
  const out = { ...BILLING_DEFAULTS };
  for (const r of rows) if (r.key in BILLING_DEFAULTS) out[r.key] = r.value;
  return out;
}

async function audit(ctx: Ctx, entity: string, entityId: number, action: string, detail: string) {
  await ctx.db<typeof schema>().insert(schema.auditLogs)
    .values({ entity, entityId, action, detail, createdBy: "owner" });
}

const customerType = z.enum(["walkin", "retail", "wholesale", "business", "website"]);
const cents = z.number().int().min(0).max(1000000000);

const itemIn = z.object({
  productId: z.number().int().positive().nullable().default(null),
  variantId: z.number().int().positive().nullable().default(null),
  bouquetId: z.number().int().positive().nullable().default(null),
  gradeId: z.number().int().positive().nullable().default(null),
  batchRef: z.string().trim().max(60).default(""),
  nameSi: z.string().trim().min(1).max(200),
  nameEn: z.string().trim().max(200).default(""),
  colour: z.string().trim().max(120).default(""),
  variety: z.string().trim().max(120).default(""),
  quality: z.string().trim().max(120).default(""),
  unit: z.string().trim().max(60).default(""),
  qtyMilli: z.number().int().min(1).max(1000000000),
  finalUnitPriceCents: cents,
  customReason: z.string().trim().max(300).default(""),
  lineDiscountCents: cents.default(0),
  imageKey: z.string().max(120).nullable().default(null),
});

type ItemIn = z.infer<typeof itemIn>;

async function originalPriceCents(ctx: Ctx, item: ItemIn, custType: string): Promise<number> {
  const db = ctx.db<typeof schema>();
  if (item.gradeId) {
    const [g] = await db.select().from(schema.qualityGrades).where(eq(schema.qualityGrades.id, item.gradeId));
    const p = custType === "wholesale" || custType === "business"
      ? (g?.wholesalePriceLkr ?? g?.retailPriceLkr) : g?.retailPriceLkr;
    if (p != null) return p * 100;
  }
  if (item.variantId) {
    const [v] = await db.select().from(schema.productVariants).where(eq(schema.productVariants.id, item.variantId));
    if (v?.priceLkr != null) return v.priceLkr * 100;
  }
  if (item.productId) {
    const [p] = await db.select().from(schema.products).where(eq(schema.products.id, item.productId));
    const price = custType === "wholesale" || custType === "business"
      ? (p?.wholesalePriceLkr ?? p?.priceLkr) : p?.priceLkr;
    if (price != null) return price * 100;
  }
  if (item.bouquetId) {
    const [b] = await db.select().from(schema.bouquets).where(eq(schema.bouquets.id, item.bouquetId));
    if (b?.priceLkr != null) return b.priceLkr * 100;
  }
  return item.finalUnitPriceCents;
}

function qtyByProduct(items: { productId: number | null; qtyMilli: number }[]) {
  const map = new Map<number, number>();
  for (const it of items) {
    if (it.productId) map.set(it.productId, (map.get(it.productId) ?? 0) + it.qtyMilli / 1000);
  }
  return map;
}
function qtyByVariant(items: { variantId: number | null; qtyMilli: number }[]) {
  const map = new Map<number, number>();
  for (const it of items) {
    if (it.variantId) map.set(it.variantId, (map.get(it.variantId) ?? 0) + it.qtyMilli / 1000);
  }
  return map;
}

/** delta > 0 adds stock back, delta < 0 deducts. Validates tracked stock never goes negative. */
async function applyStock(ctx: Ctx, productDeltas: Map<number, number>, variantDeltas: Map<number, number>, reason: string) {
  const db = ctx.db<typeof schema>();
  for (const [pid, delta] of productDeltas) {
    if (!delta) continue;
    const [row] = await db.select().from(schema.products).where(eq(schema.products.id, pid));
    if (!row) continue;
    if (row.stock != null) {
      const next = row.stock + delta;
      if (next < 0) throw new Error(`තොගය මදි: ${row.nameSi} — තියෙන්නේ ${row.stock} යි.`);
      await db.update(schema.products).set({
        stock: next,
        stockStatus: next === 0 ? "out" : row.stockStatus === "out" ? "in" : row.stockStatus,
        updatedAt: new Date(),
      }).where(eq(schema.products.id, pid));
    }
    await db.insert(schema.stockMovements).values({ productId: pid, delta: Math.round(delta), reason });
  }
  for (const [vid, delta] of variantDeltas) {
    if (!delta) continue;
    const [row] = await db.select().from(schema.productVariants).where(eq(schema.productVariants.id, vid));
    if (!row || row.stock == null) continue;
    const next = row.stock + delta;
    if (next < 0) throw new Error(`පාට වර්ගයේ තොගය මදි: ${row.nameSi} — තියෙන්නේ ${row.stock} යි.`);
    await db.update(schema.productVariants).set({
      stock: next,
      stockStatus: next === 0 ? "out" : row.stockStatus === "out" ? "in" : row.stockStatus,
      updatedAt: new Date(),
    }).where(eq(schema.productVariants.id, vid));
  }
}

async function nextRef(ctx: Ctx, kind: "invoice" | "quotation"): Promise<string> {
  const settings = await loadBillingSettings(ctx);
  const prefix = (kind === "invoice" ? settings.billingPrefix : settings.billingQuotationPrefix) || "SAR-INV";
  const year = new Date().getFullYear();
  const rows = await ctx.db<typeof schema>().select().from(schema.invoices);
  let n = rows.filter((r) => r.kind === kind && r.ref.startsWith(`${prefix}-${year}-`)).length + 1;
  const taken = new Set(rows.map((r) => r.ref));
  let ref = `${prefix}-${year}-${String(n).padStart(4, "0")}`;
  while (taken.has(ref)) { n++; ref = `${prefix}-${year}-${String(n).padStart(4, "0")}`; }
  return ref;
}

async function recomputePayment(ctx: Ctx, invoiceId: number) {
  const db = ctx.db<typeof schema>();
  const [inv] = await db.select().from(schema.invoices).where(eq(schema.invoices.id, invoiceId));
  if (!inv) return;
  const pays = await db.select().from(schema.payments).where(eq(schema.payments.invoiceId, invoiceId));
  const net = pays.reduce((s, p) => s + (p.kind === "refund" ? -p.amountCents : p.amountCents), 0);
  const hasRefund = pays.some((p) => p.kind === "refund");
  const status = inv.status === "cancelled" ? "cancelled"
    : net >= inv.grandTotalCents && inv.grandTotalCents > 0 ? "paid"
    : net > 0 ? "partial"
    : hasRefund ? "refunded" : "unpaid";
  await db.update(schema.invoices)
    .set({ paidCents: Math.max(0, net), paymentStatus: status, updatedAt: new Date() })
    .where(eq(schema.invoices.id, invoiceId));
}

const invoiceOut = z.object({
  id: z.number(), ref: z.string(), kind: z.enum(["invoice", "quotation"]),
  status: z.enum(["draft", "finalized", "cancelled", "sent", "accepted", "rejected", "converted"]),
  paymentStatus: z.enum(["paid", "partial", "unpaid", "refunded", "cancelled"]),
  customerId: z.number().nullable(), customerName: z.string(), customerPhone: z.string(),
  customerWhatsapp: z.string(), customerAddress: z.string(), customerType,
  subtotalCents: z.number(), lineDiscountCents: z.number(), invoiceDiscountCents: z.number(),
  deliveryCents: z.number(), packagingCents: z.number(), otherChargesCents: z.number(),
  roundingCents: z.number(), taxCents: z.number(), grandTotalCents: z.number(), paidCents: z.number(),
  notes: z.string(), validityDate: z.string(), stockDeducted: z.boolean(),
  sourceQuotationId: z.number().nullable(), createdBy: z.string(),
  finalizedAt: z.string().nullable(), cancelReason: z.string(),
  createdAt: z.string(), updatedAt: z.string(),
  items: z.array(z.object({
    id: z.number(), productId: z.number().nullable(), variantId: z.number().nullable(),
    bouquetId: z.number().nullable(), batchRef: z.string(), nameSi: z.string(), nameEn: z.string(),
    colour: z.string(), variety: z.string(), quality: z.string(), unit: z.string(),
    qtyMilli: z.number(), originalUnitPriceCents: z.number(), finalUnitPriceCents: z.number(),
    isCustomPrice: z.boolean(), customReason: z.string(), lineDiscountCents: z.number(),
    lineTotalCents: z.number(), imageKey: z.string().nullable(), imageUrl: z.string().nullable(),
  })),
  payments: z.array(z.object({
    id: z.number(), ref: z.string(), kind: z.enum(["payment", "refund"]),
    method: z.enum(["cash", "bank", "card", "other"]), amountCents: z.number(),
    note: z.string(), createdBy: z.string(), createdAt: z.string(),
  })),
  returns: z.array(z.object({
    id: z.number(), invoiceItemId: z.number().nullable(), itemName: z.string(),
    qtyMilli: z.number(), amountCents: z.number(), reason: z.string(),
    restocked: z.boolean(), createdBy: z.string(), createdAt: z.string(),
  })),
});

const okResponse = z.object({ ok: z.literal(true) });

export const billingActions = {
  getBilling: defineAction({
    description: "Owner-only: billing data — saved customers, invoices/quotations with item snapshots, payments, returns, audit log and billing settings.",
    request: z.object({ adminToken: adminTokenField }),
    response: z.object({
      customers: z.array(z.object({
        id: z.number(), name: z.string(), phone: z.string(), whatsapp: z.string(),
        address: z.string(), customerType, createdAt: z.string(),
      })),
      invoices: z.array(invoiceOut),
      audit: z.array(z.object({
        id: z.number(), entity: z.string(), entityId: z.number(), action: z.string(),
        detail: z.string(), createdBy: z.string(), createdAt: z.string(),
      })),
      settings: z.record(z.string(), z.string()),
    }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      const custRows = await db.select().from(schema.customers).orderBy(asc(schema.customers.name));
      const invRows = await db.select().from(schema.invoices).orderBy(desc(schema.invoices.id)).limit(1000);
      const itemRows = await db.select().from(schema.invoiceItems).orderBy(asc(schema.invoiceItems.id));
      const payRows = await db.select().from(schema.payments).orderBy(asc(schema.payments.id));
      const retRows = await db.select().from(schema.salesReturns).orderBy(desc(schema.salesReturns.id));
      const auditRows = await db.select().from(schema.auditLogs).orderBy(desc(schema.auditLogs.id)).limit(300);
      const invoices = await Promise.all(invRows.map(async (inv) => ({
        id: inv.id, ref: inv.ref, kind: inv.kind, status: inv.status, paymentStatus: inv.paymentStatus,
        customerId: inv.customerId, customerName: inv.customerName, customerPhone: inv.customerPhone,
        customerWhatsapp: inv.customerWhatsapp, customerAddress: inv.customerAddress,
        customerType: inv.customerType, subtotalCents: inv.subtotalCents,
        lineDiscountCents: inv.lineDiscountCents, invoiceDiscountCents: inv.invoiceDiscountCents,
        deliveryCents: inv.deliveryCents, packagingCents: inv.packagingCents,
        otherChargesCents: inv.otherChargesCents, roundingCents: inv.roundingCents,
        taxCents: inv.taxCents, grandTotalCents: inv.grandTotalCents, paidCents: inv.paidCents,
        notes: inv.notes, validityDate: inv.validityDate, stockDeducted: inv.stockDeducted === 1,
        sourceQuotationId: inv.sourceQuotationId, createdBy: inv.createdBy,
        finalizedAt: inv.finalizedAt ? inv.finalizedAt.toISOString() : null,
        cancelReason: inv.cancelReason,
        createdAt: inv.createdAt.toISOString(), updatedAt: inv.updatedAt.toISOString(),
        items: await Promise.all(itemRows.filter((i) => i.invoiceId === inv.id).map(async (i) => ({
          id: i.id, productId: i.productId, variantId: i.variantId, bouquetId: i.bouquetId,
          batchRef: i.batchRef, nameSi: i.nameSi, nameEn: i.nameEn, colour: i.colour,
          variety: i.variety, quality: i.quality, unit: i.unit, qtyMilli: i.qtyMilli,
          originalUnitPriceCents: i.originalUnitPriceCents, finalUnitPriceCents: i.finalUnitPriceCents,
          isCustomPrice: i.isCustomPrice === 1, customReason: i.customReason,
          lineDiscountCents: i.lineDiscountCents, lineTotalCents: i.lineTotalCents,
          imageKey: i.imageKey,
          imageUrl: i.imageBlobKey ? await ctx.blobs.getUrl(i.imageBlobKey) : null,
        }))),
        payments: payRows.filter((p) => p.invoiceId === inv.id).map((p) => ({
          id: p.id, ref: p.ref, kind: p.kind, method: p.method, amountCents: p.amountCents,
          note: p.note, createdBy: p.createdBy, createdAt: p.createdAt.toISOString(),
        })),
        returns: retRows.filter((r) => r.invoiceId === inv.id).map((r) => ({
          id: r.id, invoiceItemId: r.invoiceItemId, itemName: r.itemName, qtyMilli: r.qtyMilli,
          amountCents: r.amountCents, reason: r.reason, restocked: r.restocked === 1,
          createdBy: r.createdBy, createdAt: r.createdAt.toISOString(),
        })),
      })));
      return {
        customers: custRows.map((c) => ({
          id: c.id, name: c.name, phone: c.phone, whatsapp: c.whatsapp, address: c.address,
          customerType: c.customerType, createdAt: c.createdAt.toISOString(),
        })),
        invoices,
        audit: auditRows.map((a) => ({
          id: a.id, entity: a.entity, entityId: a.entityId, action: a.action,
          detail: a.detail, createdBy: a.createdBy, createdAt: a.createdAt.toISOString(),
        })),
        settings: await loadBillingSettings(ctx),
      };
    },
  }),

  saveCustomer: defineAction({
    description: "Owner-only: creates or updates a saved billing customer (name, phone, WhatsApp, address, type).",
    request: z.object({
      adminToken: adminTokenField,
      id: z.number().int().positive().nullable().default(null),
      name: z.string().trim().min(1).max(160),
      phone: z.string().trim().max(30).default(""),
      whatsapp: z.string().trim().max(30).default(""),
      address: z.string().trim().max(400).default(""),
      customerType: customerType.default("retail"),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      if (args.phone && !validSlPhone(args.phone)) throw new Error("දුරකථන අංකය වැරදියි. උදා: 071 413 8877 හෝ +94 71 413 8877");
      if (args.whatsapp && !validSlPhone(args.whatsapp)) throw new Error("WhatsApp අංකය වැරදියි. උදා: +94 71 946 2424");
      const db = ctx.db<typeof schema>();
      const values = {
        name: args.name, phone: args.phone, whatsapp: args.whatsapp || args.phone,
        address: args.address, customerType: args.customerType, updatedAt: new Date(),
      };
      if (args.id) {
        await db.update(schema.customers).set(values).where(eq(schema.customers.id, args.id));
        ctx.invalidateQueries();
        return { id: args.id };
      }
      const [row] = await db.insert(schema.customers).values(values).returning();
      if (!row) throw new Error("Save failed");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  deleteCustomer: defineAction({
    description: "Owner-only: deletes a saved billing customer (past invoices keep their snapshots).",
    request: z.object({ adminToken: adminTokenField, id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireAdmin(ctx, args.adminToken);
      await ctx.db<typeof schema>().delete(schema.customers).where(eq(schema.customers.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveInvoice: defineAction({
    description: "Owner-only: creates/edits a draft bill or quotation, or finalizes an invoice (validates and deducts stock once, records custom prices with originals, optional first payment). Finalized invoices need a correction reason.",
    request: z.object({
      adminToken: adminTokenField,
      id: z.number().int().positive().nullable().default(null),
      kind: z.enum(["invoice", "quotation"]).default("invoice"),
      finalize: z.boolean().default(false),
      quotationStatus: z.enum(["draft", "sent", "accepted", "rejected"]).default("draft"),
      correctionReason: z.string().trim().max(500).default(""),
      customerId: z.number().int().positive().nullable().default(null),
      saveCustomer: z.boolean().default(false),
      customerName: z.string().trim().max(160).default(""),
      customerPhone: z.string().trim().max(30).default(""),
      customerWhatsapp: z.string().trim().max(30).default(""),
      customerAddress: z.string().trim().max(400).default(""),
      customerType: customerType.default("walkin"),
      items: z.array(itemIn).min(1).max(100),
      invoiceDiscountCents: cents.default(0),
      deliveryCents: cents.default(0),
      packagingCents: cents.default(0),
      otherChargesCents: cents.default(0),
      roundingCents: z.number().int().min(-100000).max(100000).default(0),
      taxCents: cents.default(0),
      notes: z.string().trim().max(1000).default(""),
      validityDate: z.string().trim().max(30).default(""),
      initialPayment: z.object({
        amountCents: cents,
        method: z.enum(["cash", "bank", "card", "other"]).default("cash"),
      }).nullable().default(null),
    }),
    response: z.object({ id: z.number(), ref: z.string(), grandTotalCents: z.number() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      if (args.customerPhone && !validSlPhone(args.customerPhone)) {
        throw new Error("දුරකථන අංකය වැරදියි. උදා: 071 413 8877 හෝ +94 71 413 8877");
      }
      if (args.customerWhatsapp && !validSlPhone(args.customerWhatsapp)) {
        throw new Error("WhatsApp අංකය වැරදියි. උදා: +94 71 946 2424");
      }
      const settings = await loadBillingSettings(ctx);
      if (args.taxCents > 0 && !settings.billingTaxPercent) {
        throw new Error("බදු සැකසුම් දාලා නැහැ — Invoice Settings වලින් බදු ප්‍රතිශතය දාන්න.");
      }
      const db = ctx.db<typeof schema>();

      // Compute lines server-side; original price comes from the catalogue.
      const lines = [];
      let subtotal = 0;
      let lineDiscountTotal = 0;
      for (const item of args.items) {
        const original = await originalPriceCents(ctx, item, args.customerType);
        const gross = Math.round((item.qtyMilli / 1000) * item.finalUnitPriceCents);
        if (item.lineDiscountCents > gross) throw new Error(`වට්ටම වැඩියි: ${item.nameSi}`);
        const lineTotal = gross - item.lineDiscountCents;
        subtotal += lineTotal;
        lineDiscountTotal += item.lineDiscountCents;
        lines.push({
          ...item, originalUnitPriceCents: original,
          isCustomPrice: original !== item.finalUnitPriceCents ? 1 : 0,
          lineTotalCents: lineTotal,
        });
      }
      if (args.invoiceDiscountCents > subtotal) throw new Error("බිල් වට්ටම එකතුවට වඩා වැඩියි.");
      const grand = subtotal - args.invoiceDiscountCents + args.deliveryCents
        + args.packagingCents + args.otherChargesCents + args.roundingCents + args.taxCents;
      if (grand < 0) throw new Error("එකතුව ඍණ වෙන්න බැහැ.");

      // Customer record
      let customerId = args.customerId;
      if (args.saveCustomer && args.customerName && !customerId) {
        const [row] = await db.insert(schema.customers).values({
          name: args.customerName, phone: args.customerPhone,
          whatsapp: args.customerWhatsapp || args.customerPhone,
          address: args.customerAddress,
          customerType: args.customerType === "walkin" ? "retail" : args.customerType,
        }).returning();
        customerId = row?.id ?? null;
      }

      const values = {
        kind: args.kind, customerId,
        customerName: args.customerName, customerPhone: args.customerPhone,
        customerWhatsapp: args.customerWhatsapp || args.customerPhone,
        customerAddress: args.customerAddress, customerType: args.customerType,
        subtotalCents: subtotal, lineDiscountCents: lineDiscountTotal,
        invoiceDiscountCents: args.invoiceDiscountCents, deliveryCents: args.deliveryCents,
        packagingCents: args.packagingCents, otherChargesCents: args.otherChargesCents,
        roundingCents: args.roundingCents, taxCents: args.taxCents,
        grandTotalCents: grand, notes: args.notes, validityDate: args.validityDate,
        updatedAt: new Date(),
      };

      let invoiceId: number;
      let ref: string;
      let oldItems: { productId: number | null; variantId: number | null; qtyMilli: number }[] = [];
      let wasFinalized = false;
      let wasDeducted = false;

      if (args.id) {
        const [existing] = await db.select().from(schema.invoices).where(eq(schema.invoices.id, args.id));
        if (!existing) throw new Error("බිල හමු වුණේ නැහැ.");
        if (existing.status === "cancelled") throw new Error("අවලංගු කළ බිලක් වෙනස් කරන්න බැහැ.");
        if (existing.status === "converted") throw new Error("බිලක් වුණු quotation එක වෙනස් කරන්න බැහැ.");
        wasFinalized = existing.status === "finalized";
        wasDeducted = existing.stockDeducted === 1;
        if (wasFinalized && !args.correctionReason) {
          throw new Error("අවසන් කළ බිලක් නිවැරදි කරන්න හේතුවක් දාන්න.");
        }
        oldItems = await db.select().from(schema.invoiceItems)
          .where(eq(schema.invoiceItems.invoiceId, args.id));
        invoiceId = existing.id;
        ref = existing.ref;
        await db.update(schema.invoices).set(values).where(eq(schema.invoices.id, invoiceId));
        await db.delete(schema.invoiceItems).where(eq(schema.invoiceItems.invoiceId, invoiceId));
        if (wasFinalized) {
          await audit(ctx, "invoice", invoiceId, "corrected",
            `${ref}: ${args.correctionReason} · පැරණි එකතුව Rs. ${(existing.grandTotalCents / 100).toFixed(2)} → අලුත් Rs. ${(grand / 100).toFixed(2)}`);
        }
      } else {
        ref = await nextRef(ctx, args.kind);
        const [row] = await db.insert(schema.invoices).values({ ref, ...values }).returning();
        if (!row) throw new Error("Save failed");
        invoiceId = row.id;
        await audit(ctx, args.kind, invoiceId, "created", `${ref} · Rs. ${(grand / 100).toFixed(2)}`);
      }

      for (const line of lines) {
        let imageBlobKey: string | null = null;
        if (line.variantId) {
          const [v] = await db.select().from(schema.productVariants).where(eq(schema.productVariants.id, line.variantId));
          imageBlobKey = v?.imageBlobKey ?? null;
        }
        if (!imageBlobKey && line.productId) {
          const [p] = await db.select().from(schema.products).where(eq(schema.products.id, line.productId));
          imageBlobKey = p?.imageBlobKey ?? null;
        }
        if (!imageBlobKey && line.bouquetId) {
          const [b] = await db.select().from(schema.bouquets).where(eq(schema.bouquets.id, line.bouquetId));
          imageBlobKey = b?.imageBlobKey ?? null;
        }
        await db.insert(schema.invoiceItems).values({
          invoiceId, productId: line.productId, variantId: line.variantId, bouquetId: line.bouquetId,
          batchRef: line.batchRef, nameSi: line.nameSi, nameEn: line.nameEn, colour: line.colour,
          variety: line.variety, quality: line.quality, unit: line.unit, qtyMilli: line.qtyMilli,
          originalUnitPriceCents: line.originalUnitPriceCents,
          finalUnitPriceCents: line.finalUnitPriceCents,
          isCustomPrice: line.isCustomPrice, customReason: line.customReason,
          lineDiscountCents: line.lineDiscountCents, lineTotalCents: line.lineTotalCents,
          imageKey: line.imageKey, imageBlobKey,
        });
        if (line.isCustomPrice) {
          await audit(ctx, "invoice", invoiceId, "custom-price",
            `${ref} · ${line.nameSi}: Rs. ${(line.originalUnitPriceCents / 100).toFixed(2)} → Rs. ${(line.finalUnitPriceCents / 100).toFixed(2)}${line.customReason ? ` · ${line.customReason}` : ""}`);
        }
      }

      // Status + stock
      if (args.kind === "quotation") {
        await db.update(schema.invoices).set({ status: args.quotationStatus, updatedAt: new Date() })
          .where(eq(schema.invoices.id, invoiceId));
      } else if (args.finalize || wasFinalized) {
        const newByProduct = qtyByProduct(lines);
        const newByVariant = qtyByVariant(lines);
        if (wasDeducted) {
          // Correction: return old quantities, deduct new (net delta).
          const oldByProduct = qtyByProduct(oldItems);
          const oldByVariant = qtyByVariant(oldItems);
          const pDelta = new Map<number, number>();
          for (const [pid, q] of oldByProduct) pDelta.set(pid, (pDelta.get(pid) ?? 0) + q);
          for (const [pid, q] of newByProduct) pDelta.set(pid, (pDelta.get(pid) ?? 0) - q);
          const vDelta = new Map<number, number>();
          for (const [vid, q] of oldByVariant) vDelta.set(vid, (vDelta.get(vid) ?? 0) + q);
          for (const [vid, q] of newByVariant) vDelta.set(vid, (vDelta.get(vid) ?? 0) - q);
          await applyStock(ctx, pDelta, vDelta, `Invoice ${ref} correction`);
        } else {
          const pDelta = new Map<number, number>();
          for (const [pid, q] of newByProduct) pDelta.set(pid, -q);
          const vDelta = new Map<number, number>();
          for (const [vid, q] of newByVariant) vDelta.set(vid, -q);
          await applyStock(ctx, pDelta, vDelta, `Invoice ${ref} sale`);
        }
        await db.update(schema.invoices).set({
          status: "finalized", stockDeducted: 1,
          finalizedAt: wasFinalized ? undefined : new Date(), updatedAt: new Date(),
        }).where(eq(schema.invoices.id, invoiceId));
        if (!wasFinalized) await audit(ctx, "invoice", invoiceId, "finalized", `${ref} · තොගය අඩු කළා`);
      }

      if (args.initialPayment && args.initialPayment.amountCents > 0) {
        const payCount = (await db.select().from(schema.payments)).length + 1;
        await db.insert(schema.payments).values({
          invoiceId, ref: `PAY-${new Date().getFullYear()}-${String(payCount).padStart(4, "0")}`,
          kind: "payment", method: args.initialPayment.method,
          amountCents: args.initialPayment.amountCents, note: "බිල හදද්දී ගෙවීම",
        });
        await audit(ctx, "invoice", invoiceId, "payment",
          `${ref} · Rs. ${(args.initialPayment.amountCents / 100).toFixed(2)} (${args.initialPayment.method})`);
      }
      await recomputePayment(ctx, invoiceId);
      ctx.invalidateQueries();
      return { id: invoiceId, ref, grandTotalCents: grand };
    },
  }),

  cancelInvoice: defineAction({
    description: "Owner-only: cancels a finalized invoice with a reason, reversing deducted stock and keeping the audit trail.",
    request: z.object({
      adminToken: adminTokenField,
      id: z.number().int().positive(),
      reason: z.string().trim().min(1).max(500),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      const [inv] = await db.select().from(schema.invoices).where(eq(schema.invoices.id, args.id));
      if (!inv) throw new Error("බිල හමු වුණේ නැහැ.");
      if (inv.status === "cancelled") throw new Error("මේ බිල දැනටමත් අවලංගු කරලා.");
      if (inv.stockDeducted === 1) {
        const items = await db.select().from(schema.invoiceItems)
          .where(eq(schema.invoiceItems.invoiceId, args.id));
        await applyStock(ctx, qtyByProduct(items), qtyByVariant(items), `Invoice ${inv.ref} cancelled`);
      }
      await db.update(schema.invoices).set({
        status: "cancelled", paymentStatus: "cancelled", stockDeducted: 0,
        cancelledAt: new Date(), cancelReason: args.reason, updatedAt: new Date(),
      }).where(eq(schema.invoices.id, args.id));
      await audit(ctx, "invoice", args.id, "cancelled", `${inv.ref}: ${args.reason}`);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteDraftInvoice: defineAction({
    description: "Owner-only: deletes a draft invoice or quotation (finalized invoices cannot be deleted, only cancelled).",
    request: z.object({ adminToken: adminTokenField, id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      const [inv] = await db.select().from(schema.invoices).where(eq(schema.invoices.id, args.id));
      if (!inv) throw new Error("බිල හමු වුණේ නැහැ.");
      if (inv.status === "finalized") throw new Error("අවසන් කළ බිල මකන්න බැහැ — අවලංගු කරන්න.");
      await db.delete(schema.invoiceItems).where(eq(schema.invoiceItems.invoiceId, args.id));
      await db.delete(schema.payments).where(eq(schema.payments.invoiceId, args.id));
      await db.delete(schema.invoices).where(eq(schema.invoices.id, args.id));
      await audit(ctx, inv.kind, args.id, "deleted-draft", inv.ref);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  convertQuotation: defineAction({
    description: "Owner-only: converts an accepted quotation into a new draft invoice with the same customer and items (no stock deducted until finalized).",
    request: z.object({ adminToken: adminTokenField, id: z.number().int().positive() }),
    response: z.object({ id: z.number(), ref: z.string() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      const [q] = await db.select().from(schema.invoices).where(eq(schema.invoices.id, args.id));
      if (!q || q.kind !== "quotation") throw new Error("Quotation එක හමු වුණේ නැහැ.");
      if (q.status === "converted") throw new Error("මේ quotation එක දැනටමත් බිලක් කරලා.");
      const ref = await nextRef(ctx, "invoice");
      const [row] = await db.insert(schema.invoices).values({
        ref, kind: "invoice", status: "draft", customerId: q.customerId,
        customerName: q.customerName, customerPhone: q.customerPhone,
        customerWhatsapp: q.customerWhatsapp, customerAddress: q.customerAddress,
        customerType: q.customerType, subtotalCents: q.subtotalCents,
        lineDiscountCents: q.lineDiscountCents, invoiceDiscountCents: q.invoiceDiscountCents,
        deliveryCents: q.deliveryCents, packagingCents: q.packagingCents,
        otherChargesCents: q.otherChargesCents, roundingCents: q.roundingCents,
        taxCents: q.taxCents, grandTotalCents: q.grandTotalCents, notes: q.notes,
        sourceQuotationId: q.id,
      }).returning();
      if (!row) throw new Error("Save failed");
      const items = await db.select().from(schema.invoiceItems)
        .where(eq(schema.invoiceItems.invoiceId, args.id));
      for (const i of items) {
        await db.insert(schema.invoiceItems).values({
          invoiceId: row.id, productId: i.productId, variantId: i.variantId, bouquetId: i.bouquetId,
          batchRef: i.batchRef, nameSi: i.nameSi, nameEn: i.nameEn, colour: i.colour,
          variety: i.variety, quality: i.quality, unit: i.unit, qtyMilli: i.qtyMilli,
          originalUnitPriceCents: i.originalUnitPriceCents,
          finalUnitPriceCents: i.finalUnitPriceCents, isCustomPrice: i.isCustomPrice,
          customReason: i.customReason, lineDiscountCents: i.lineDiscountCents,
          lineTotalCents: i.lineTotalCents, imageKey: i.imageKey, imageBlobKey: i.imageBlobKey,
        });
      }
      await db.update(schema.invoices).set({ status: "converted", updatedAt: new Date() })
        .where(eq(schema.invoices.id, args.id));
      await audit(ctx, "quotation", args.id, "converted", `${q.ref} → ${ref}`);
      ctx.invalidateQueries();
      return { id: row.id, ref };
    },
  }),

  recordPayment: defineAction({
    description: "Owner-only: records a payment (cash/bank/card/other) or refund against an invoice and updates its payment status; returns a receipt reference.",
    request: z.object({
      adminToken: adminTokenField,
      invoiceId: z.number().int().positive(),
      kind: z.enum(["payment", "refund"]).default("payment"),
      method: z.enum(["cash", "bank", "card", "other"]).default("cash"),
      amountCents: cents,
      note: z.string().trim().max(500).default(""),
    }),
    response: z.object({ ref: z.string() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      if (args.amountCents <= 0) throw new Error("ගෙවීමේ මුදල දාන්න.");
      const db = ctx.db<typeof schema>();
      const [inv] = await db.select().from(schema.invoices).where(eq(schema.invoices.id, args.invoiceId));
      if (!inv) throw new Error("බිල හමු වුණේ නැහැ.");
      if (inv.status === "cancelled") throw new Error("අවලංගු බිලකට ගෙවීම් දාන්න බැහැ.");
      const payCount = (await db.select().from(schema.payments)).length + 1;
      const ref = `PAY-${new Date().getFullYear()}-${String(payCount).padStart(4, "0")}`;
      await db.insert(schema.payments).values({
        invoiceId: args.invoiceId, ref, kind: args.kind, method: args.method,
        amountCents: args.amountCents, note: args.note,
      });
      await audit(ctx, "invoice", args.invoiceId, args.kind,
        `${inv.ref} · ${ref} · Rs. ${(args.amountCents / 100).toFixed(2)} (${args.method})${args.note ? ` · ${args.note}` : ""}`);
      await recomputePayment(ctx, args.invoiceId);
      ctx.invalidateQueries();
      return { ref };
    },
  }),

  createReturn: defineAction({
    description: "Owner-only: records a sales return against an invoice item with reason and amount; stock is added back only when confirmed sellable.",
    request: z.object({
      adminToken: adminTokenField,
      invoiceId: z.number().int().positive(),
      invoiceItemId: z.number().int().positive().nullable().default(null),
      qtyMilli: z.number().int().min(1).max(1000000000),
      amountCents: cents.default(0),
      reason: z.string().trim().min(1).max(500),
      restock: z.boolean().default(false),
      refundNow: z.boolean().default(false),
      refundMethod: z.enum(["cash", "bank", "card", "other"]).default("cash"),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      const [inv] = await db.select().from(schema.invoices).where(eq(schema.invoices.id, args.invoiceId));
      if (!inv) throw new Error("බිල හමු වුණේ නැහැ.");
      let itemName = "";
      if (args.invoiceItemId) {
        const [item] = await db.select().from(schema.invoiceItems)
          .where(eq(schema.invoiceItems.id, args.invoiceItemId));
        if (!item || item.invoiceId !== args.invoiceId) throw new Error("බිලේ අයිතමය හමු වුණේ නැහැ.");
        if (args.qtyMilli > item.qtyMilli) throw new Error("ආපසු දෙන ප්‍රමාණය විකුණූ ප්‍රමාණයට වඩා වැඩියි.");
        itemName = item.nameSi;
        if (args.restock && item.productId) {
          await applyStock(ctx,
            new Map([[item.productId, args.qtyMilli / 1000]]),
            item.variantId ? new Map([[item.variantId, args.qtyMilli / 1000]]) : new Map(),
            `Return ${inv.ref}`);
        }
      }
      await db.insert(schema.salesReturns).values({
        invoiceId: args.invoiceId, invoiceItemId: args.invoiceItemId, itemName,
        qtyMilli: args.qtyMilli, amountCents: args.amountCents, reason: args.reason,
        restocked: args.restock ? 1 : 0,
      });
      await audit(ctx, "invoice", args.invoiceId, "return",
        `${inv.ref} · ${itemName} × ${args.qtyMilli / 1000} · Rs. ${(args.amountCents / 100).toFixed(2)} · ${args.reason}${args.restock ? " · තොගයට දැම්මා" : " · තොගයට දැම්මේ නැහැ"}`);
      if (args.refundNow && args.amountCents > 0) {
        const payCount = (await db.select().from(schema.payments)).length + 1;
        await db.insert(schema.payments).values({
          invoiceId: args.invoiceId,
          ref: `PAY-${new Date().getFullYear()}-${String(payCount).padStart(4, "0")}`,
          kind: "refund", method: args.refundMethod, amountCents: args.amountCents,
          note: `Return refund: ${args.reason}`,
        });
        await recomputePayment(ctx, args.invoiceId);
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveBillingSettings: defineAction({
    description: "Owner-only: saves invoice/billing settings (business header, prefixes, currency, footer, thermal width, optional tax).",
    request: z.object({ adminToken: adminTokenField, values: z.record(z.string().max(60), z.string().max(500)) }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      for (const [key, value] of Object.entries(args.values)) {
        if (!(key in BILLING_DEFAULTS)) continue;
        await db.insert(schema.settings).values({ key, value })
          .onConflictDoUpdate({ target: schema.settings.key, set: { value } });
      }
      await audit(ctx, "settings", 0, "billing-settings", "Invoice settings updated");
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
};
