import { api, type ApiResponse } from "./api";

export type BillingData = ApiResponse<typeof api, "getBilling">;
export type Invoice = BillingData["invoices"][number];
export type BillCustomer = BillingData["customers"][number];
export type AuditEntry = BillingData["audit"][number];

export const inputCls = "h-11 w-full rounded-xl bg-[var(--bg)] px-3 ring-1 ring-[var(--border)] outline-none focus:ring-2 focus:ring-[var(--gold)]";
export const labelCls = "mb-1 block text-sm font-semibold text-[var(--dim)]";
export const btnCls = "rounded-full bg-[var(--green)] px-5 py-2.5 font-semibold text-[#F7F5EF] disabled:opacity-50";
export const ghostCls = "rounded-full px-4 py-2 font-medium ring-1 ring-[var(--border)] disabled:opacity-50";
export const cardCls = "rounded-3xl bg-[var(--surface)] p-5 shadow ring-1 ring-[var(--border)]";

export const CUSTOMER_TYPES = [
  { id: "walkin", label: "🚶 Walk-in (සාප්පුවට ආපු)" },
  { id: "retail", label: "🌸 Retail (සිල්ලර)" },
  { id: "wholesale", label: "📦 Wholesale (තොග)" },
  { id: "business", label: "🏢 Business (ව්‍යාපාර)" },
  { id: "website", label: "🌐 Website" },
] as const;
export type CustomerType = (typeof CUSTOMER_TYPES)[number]["id"];
export const custTypeLabel = (t: string) => CUSTOMER_TYPES.find((c) => c.id === t)?.label ?? t;

export const PAYMENT_METHODS = [
  { id: "cash", label: "💵 Cash (මුදල්)" },
  { id: "bank", label: "🏦 Bank Transfer" },
  { id: "card", label: "💳 Card" },
  { id: "other", label: "🔖 Other" },
] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]["id"];
export const methodLabel = (m: string) => PAYMENT_METHODS.find((p) => p.id === m)?.label ?? m;

export const paymentStatusLabel: Record<string, string> = {
  paid: "✅ Paid (ගෙවලා ඉවරයි)",
  partial: "🟡 Partially Paid (කොටසක් ගෙවලා)",
  unpaid: "🔴 Unpaid (ගෙවලා නැහැ)",
  refunded: "↩️ Refunded (ආපසු දුන්නා)",
  cancelled: "❌ Cancelled (අවලංගු)",
};
export const invoiceStatusLabel: Record<string, string> = {
  draft: "📝 Draft",
  finalized: "✅ Finalized",
  cancelled: "❌ Cancelled",
  sent: "📨 Sent",
  accepted: "✔ Accepted",
  rejected: "✖ Rejected",
  converted: "🧾 Converted to Invoice",
};

export const toCents = (v: string): number => {
  const n = Number(v.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
};
export const centsToInput = (cents: number) => (cents / 100).toFixed(2).replace(/\.00$/, "");

export function validSlPhoneClient(raw: string): boolean {
  const d = raw.replace(/[\s()-]/g, "");
  return /^(\+94|94|0)[1-9]\d{8}$/.test(d);
}
