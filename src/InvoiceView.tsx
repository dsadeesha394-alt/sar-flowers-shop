import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { actionFields } from "./fields";
import type { Actions } from "../server/src/actions";

const FIELDS = actionFields<typeof Actions>();
import { imgOf } from "./App";
import { downloadInvoicePdf, qtyFmt, rs, shareInvoiceWhatsApp } from "./billingPdf";
import {
  PAYMENT_METHODS, btnCls, cardCls, custTypeLabel, ghostCls, inputCls, invoiceStatusLabel,
  labelCls, methodLabel, paymentStatusLabel, toCents,
  type AuditEntry, type Invoice, type PaymentMethod,
} from "./billingShared";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className={labelCls}>{label}</span>{children}</label>;
}

export function InvoiceView({ invoice, settings, audit, onBack, onEdit, onConverted }: {
  invoice: Invoice; settings: Record<string, string>; audit: AuditEntry[];
  onBack: () => void; onEdit: (inv: Invoice) => void; onConverted: (id: number) => void;
}) {
  const qc = useQueryClient();
  const [thermal, setThermal] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("cash");
  const [payKind, setPayKind] = useState<"payment" | "refund">("payment");
  const [payNote, setPayNote] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [showCancel, setShowCancel] = useState(false);
  const [retItemId, setRetItemId] = useState<number | null>(null);
  const [retQty, setRetQty] = useState("1");
  const [retAmount, setRetAmount] = useState("");
  const [retReason, setRetReason] = useState("");
  const [retRestock, setRetRestock] = useState(false);
  const [retRefund, setRetRefund] = useState(false);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["billing"] });
    qc.invalidateQueries({ queryKey: ["admin"] });
    qc.invalidateQueries({ queryKey: ["shop"] });
  };
  const balance = invoice.grandTotalCents - invoice.paidCents;
  const date = new Date(invoice.finalizedAt ?? invoice.createdAt);

  const run = async (fn: () => Promise<string>) => {
    setBusy(true); setError(""); setNotice("");
    try { setNotice(await fn()); } catch (e) {
      setError(e instanceof Error ? e.message : "වැරදුණා. ආයෙත් උත්සාහ කරන්න.");
    } finally { setBusy(false); }
  };

  const payment = useMutation({
    mutationFn: () => api.recordPayment({
      invoiceId: invoice.id, kind: payKind, method: payMethod,
      amountCents: toCents(payAmount), note: payNote.trim(),
    }),
    onSuccess: (r) => {
      setNotice(`ගෙවීම සටහන් වුණා. Receipt: ${r.ref}`);
      setPayAmount(""); setPayNote(""); invalidate();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "ගෙවීම දාන්න බැරි වුණා."),
  });
  const cancel = useMutation({
    mutationFn: () => api.cancelInvoice({ id: invoice.id, reason: cancelReason.trim() }),
    onSuccess: () => { setNotice("බිල අවලංගු කළා. තොගය ආපසු දැම්මා."); setShowCancel(false); invalidate(); },
    onError: (e) => setError(e instanceof Error ? e.message : "අවලංගු කරන්න බැරි වුණා."),
  });
  const convert = useMutation({
    mutationFn: () => api.convertQuotation({ id: invoice.id }),
    onSuccess: (r) => { invalidate(); onConverted(r.id); },
    onError: (e) => setError(e instanceof Error ? e.message : "Convert කරන්න බැරි වුණා."),
  });
  const doReturn = useMutation({
    mutationFn: () => api.createReturn({
      invoiceId: invoice.id, invoiceItemId: retItemId,
      qtyMilli: Math.round((Number(retQty) || 0) * 1000),
      amountCents: toCents(retAmount), reason: retReason.trim(),
      restock: retRestock, refundNow: retRefund, refundMethod: "cash",
    }),
    onSuccess: () => {
      setNotice("Return එක සටහන් වුණා.");
      setRetReason(""); setRetAmount(""); setRetRestock(false); setRetRefund(false);
      invalidate();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Return එක දාන්න බැරි වුණා."),
  });

  const invAudit = audit.filter((a) => a.entityId === invoice.id);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onBack} className={ghostCls}>← ආපසු</button>
        <h3 className="font-display text-2xl font-extrabold">{invoice.ref}</h3>
        <span className="rounded-full bg-[var(--sage)] px-3 py-1 text-sm font-semibold text-[var(--green)]">
          {invoiceStatusLabel[invoice.status]}
        </span>
        <span className="rounded-full bg-[var(--champagne-tint)] px-3 py-1 text-sm font-semibold text-[#131914]">
          {paymentStatusLabel[invoice.paymentStatus]}
        </span>
        <div className="ml-auto flex gap-1" role="group" aria-label="Receipt වර්ගය">
          <button type="button" aria-pressed={!thermal} onClick={() => setThermal(false)}
            className={`rounded-full px-3 py-1.5 font-semibold ${!thermal ? "bg-[var(--green)] text-[#F7F5EF]" : "ring-1 ring-[var(--border)]"}`}>A4 Invoice</button>
          <button type="button" aria-pressed={thermal} onClick={() => setThermal(true)}
            className={`rounded-full px-3 py-1.5 font-semibold ${thermal ? "bg-[var(--green)] text-[#F7F5EF]" : "ring-1 ring-[var(--border)]"}`}>Thermal Receipt</button>
        </div>
      </div>

      {notice && <p role="status" className="rounded-2xl bg-[var(--sage-tint)] px-4 py-3 font-medium text-[var(--botanical)] ring-1 ring-[var(--sage)] dark:text-[#F7F5EF]">{notice}</p>}
      {error && <p role="alert" className="rounded-2xl bg-[var(--rose-tint)] px-4 py-3 font-semibold text-[var(--rose-ink)] ring-1 ring-[var(--rose)]">{error}</p>}

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        {/* Invoice preview */}
        <article className={`mx-auto w-full overflow-hidden rounded-2xl bg-white text-[#131914] shadow ring-1 ring-[var(--border)] ${thermal ? "max-w-sm" : "max-w-3xl"}`}
          aria-label={`${invoice.ref} invoice preview`}>
          <header className="bg-[#16382A] px-6 py-5 text-center">
            <p className="font-latin text-3xl font-bold tracking-wide text-[#F7F5EF]">{settings.billingBusinessName || "S.A.R FLOWERS SHOP"}</p>
            <p className="text-sm font-medium text-[#E4D5B8]">{settings.billingTagline || "Fresh Flower Buying & Selling"}</p>
            <p className="mt-1 text-sm text-[#B8CBB7]">{settings.billingAddress}</p>
            <p className="text-sm text-[#B8CBB7]">Tel: {settings.billingPhone1} / {settings.billingPhone2} · WhatsApp: {settings.billingWhatsapp}</p>
          </header>
          <div className="h-1 bg-[#C6A76B]" />
          <div className="px-6 py-5">
            <div className="flex flex-wrap justify-between gap-2">
              <h4 className="font-latin text-2xl font-bold">{invoice.kind === "quotation" ? "QUOTATION" : "INVOICE"}</h4>
              <p className="font-bold text-[#16382A]">{invoice.ref}</p>
            </div>
            <div className="mt-1 flex flex-wrap justify-between gap-2 text-sm text-[#778078]">
              <span>{date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })} · {date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</span>
              <span>{custTypeLabel(invoice.customerType)}</span>
            </div>
            <p className="mt-3 font-semibold">
              {invoice.customerName || "Walk-in Customer"}
              {invoice.customerPhone && <span className="font-normal text-[#778078]"> · {invoice.customerPhone}</span>}
            </p>
            {invoice.customerAddress && <p className="text-sm text-[#778078]">{invoice.customerAddress}</p>}
            {invoice.kind === "quotation" && invoice.validityDate && (
              <p className="text-sm text-[#778078]">වලංගුයි: {invoice.validityDate} දක්වා</p>
            )}

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-[15px]">
                <thead>
                  <tr className="bg-[#EFF3EC] text-[#16382A]">
                    <th className="px-2 py-2 font-bold">අයිතමය</th>
                    <th className="px-2 py-2 text-right font-bold">ප්‍රමාණය</th>
                    <th className="px-2 py-2 text-right font-bold">ඒකක මිල</th>
                    <th className="px-2 py-2 text-right font-bold">එකතුව</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((i, idx) => {
                    const img = imgOf(i.imageUrl, i.imageKey);
                    return (
                      <tr key={i.id} className="border-b border-[#DCE5DB] align-top">
                        <td className="px-2 py-2">
                          <span className="flex items-center gap-2">
                            {!thermal && img && <img src={img} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />}
                            <span>
                              <span className="font-semibold">{idx + 1}. {i.nameSi}</span>
                              {i.nameEn && i.nameEn !== i.nameSi && <span className="text-[#778078]"> ({i.nameEn})</span>}
                              <span className="block text-sm text-[#778078]">
                                {[i.colour, i.variety, i.quality, i.batchRef].filter(Boolean).join(" · ")}
                                {i.isCustomPrice && <span className="ml-1 rounded bg-[var(--champagne)] px-1 text-[11px] font-bold text-[#131914]">CUSTOM PRICE</span>}
                              </span>
                              {i.isCustomPrice && (
                                <span className="block text-sm text-[var(--rose-ink)]">
                                  සාමාන්‍ය {rs(i.originalUnitPriceCents)} → {rs(i.finalUnitPriceCents)}{i.customReason ? ` · ${i.customReason}` : ""}
                                </span>
                              )}
                              {i.lineDiscountCents > 0 && <span className="block text-sm text-[#778078]">වට්ටම −{rs(i.lineDiscountCents)}</span>}
                            </span>
                          </span>
                        </td>
                        <td className="px-2 py-2 text-right">{qtyFmt(i.qtyMilli)}<span className="block text-sm text-[#778078]">{i.unit}</span></td>
                        <td className="px-2 py-2 text-right">{rs(i.finalUnitPriceCents)}</td>
                        <td className="px-2 py-2 text-right font-bold">{rs(i.lineTotalCents)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <dl className="ml-auto mt-4 grid max-w-xs gap-1">
              <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-medium">{rs(invoice.subtotalCents)}</dd></div>
              {invoice.lineDiscountCents > 0 && <div className="flex justify-between text-[#778078]"><dt>අයිතම වට්ටම්</dt><dd>− {rs(invoice.lineDiscountCents)}</dd></div>}
              {invoice.invoiceDiscountCents > 0 && <div className="flex justify-between"><dt>වට්ටම</dt><dd>− {rs(invoice.invoiceDiscountCents)}</dd></div>}
              {invoice.deliveryCents > 0 && <div className="flex justify-between"><dt>Delivery</dt><dd>{rs(invoice.deliveryCents)}</dd></div>}
              {invoice.packagingCents > 0 && <div className="flex justify-between"><dt>Packaging</dt><dd>{rs(invoice.packagingCents)}</dd></div>}
              {invoice.otherChargesCents > 0 && <div className="flex justify-between"><dt>වෙනත් ගාස්තු</dt><dd>{rs(invoice.otherChargesCents)}</dd></div>}
              {invoice.taxCents > 0 && <div className="flex justify-between"><dt>{settings.billingTaxName || "Tax"}</dt><dd>{rs(invoice.taxCents)}</dd></div>}
              {invoice.roundingCents !== 0 && <div className="flex justify-between"><dt>Rounding</dt><dd>{invoice.roundingCents < 0 ? "− " : ""}{rs(Math.abs(invoice.roundingCents))}</dd></div>}
              <div className="flex justify-between border-t-2 border-[#B8934F] pt-2 text-xl font-extrabold text-[#16382A]">
                <dt>GRAND TOTAL</dt><dd>{rs(invoice.grandTotalCents)}</dd>
              </div>
              <div className="flex justify-between"><dt>ගෙවලා</dt><dd className="font-medium">{rs(invoice.paidCents)}</dd></div>
              <div className={`flex justify-between font-bold ${balance > 0 ? "text-[var(--rose-ink)]" : ""}`}>
                <dt>ඉතිරිය</dt><dd>{rs(Math.max(0, balance))}</dd>
              </div>
            </dl>
            {invoice.notes && <p className="mt-3 text-sm text-[#778078]">සටහන: {invoice.notes}</p>}
            {invoice.status === "cancelled" && (
              <p className="mt-3 rounded-xl bg-[var(--rose-tint)] px-3 py-2 font-semibold text-[var(--rose-ink)]">
                ❌ අවලංගු කළා{invoice.cancelReason ? `: ${invoice.cancelReason}` : ""}
              </p>
            )}
            <footer className="mt-6 border-t border-[#DCE5DB] pt-4 text-center">
              <p className="font-semibold text-[#16382A]">{settings.billingFooter || "ස්තූතියි! Thank you for your business."}</p>
              <p className="mt-1 text-sm text-[#778078]">{settings.billingBusinessName} · {settings.billingAddress}</p>
              <p className="text-sm text-[#778078]">Tel: {settings.billingPhone1} / {settings.billingPhone2} · WhatsApp: {settings.billingWhatsapp}</p>
              {settings.billingNote && <p className="text-sm text-[#778078]">{settings.billingNote}</p>}
            </footer>
          </div>
        </article>

        {/* Actions */}
        <div className="grid content-start gap-5">
          <section className={cardCls}>
            <h4 className="font-display text-lg font-bold">📤 යවන්න / මුද්‍රණය</h4>
            <div className="mt-3 grid gap-2">
              <button type="button" disabled={busy} className="rounded-full bg-[#1faa55] px-5 py-3 text-lg font-bold text-white disabled:opacity-50"
                onClick={() => run(() => shareInvoiceWhatsApp(invoice, settings))}>
                💬 WhatsApp මඟින් බිල යවන්න
              </button>
              <button type="button" disabled={busy} className={btnCls}
                onClick={() => run(async () => { await downloadInvoicePdf(invoice, settings, thermal); return `${thermal ? "Thermal receipt" : "A4 invoice"} PDF එක download වුණා.`; })}>
                📄 {thermal ? "Thermal Receipt" : "A4 Invoice"} PDF බාගන්න / මුද්‍රණයට
              </button>
              <button type="button" disabled={busy} className={ghostCls}
                onClick={() => run(async () => { await downloadInvoicePdf(invoice, settings, !thermal); return "PDF එක download වුණා."; })}>
                🖨️ {thermal ? "A4" : "Thermal"} PDF එකත් බාගන්න (Reprint)
              </button>
              {invoice.kind === "quotation" && invoice.status !== "converted" && (
                <button type="button" disabled={convert.isPending} className={btnCls} onClick={() => convert.mutate()}>
                  🧾 මේ Quotation එක බිලක් කරන්න
                </button>
              )}
              {invoice.status !== "cancelled" && invoice.status !== "converted" && (
                <button type="button" className={ghostCls} onClick={() => onEdit(invoice)}>
                  ✏️ {invoice.status === "finalized" ? "නිවැරදි කරන්න (හේතුවක් එක්ක)" : "සංස්කරණය කරන්න"}
                </button>
              )}
              {invoice.kind === "invoice" && invoice.status === "finalized" && !showCancel && (
                <button type="button" className="rounded-full px-4 py-2 font-semibold text-[var(--rose-ink)] ring-1 ring-[var(--rose)]"
                  onClick={() => setShowCancel(true)}>❌ බිල අවලංගු කරන්න</button>
              )}
              {showCancel && (
                <div className="grid gap-2 rounded-2xl bg-[var(--bg)] p-3 ring-1 ring-[var(--border)]">
                  <Field label="අවලංගු කිරීමට හේතුව *">
                    <input {...FIELDS.cancelInvoice.reason} aria-label="අවලංගු කිරීමට හේතුව" value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)} className={inputCls} />
                  </Field>
                  <p className="text-sm text-[var(--dim)]">තොගය ආපසු එකතු වෙනවා. බිල ඉතිහාසයේ තියෙනවා.</p>
                  <div className="flex gap-2">
                    <button type="button" disabled={cancel.isPending || !cancelReason.trim()}
                      onClick={() => cancel.mutate()} className="rounded-full bg-[var(--rose)] px-4 py-2 font-bold text-[#131914] disabled:opacity-50">
                      ඔව්, අවලංගු කරන්න
                    </button>
                    <button type="button" className={ghostCls} onClick={() => setShowCancel(false)}>නැහැ</button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {invoice.kind === "invoice" && invoice.status !== "cancelled" && (
            <section className={cardCls}>
              <h4 className="font-display text-lg font-bold">💵 ගෙවීම් (Payments)</h4>
              <p className="mt-1 text-[var(--dim)]">
                එකතුව {rs(invoice.grandTotalCents)} · ගෙවලා {rs(invoice.paidCents)} ·{" "}
                <strong className={balance > 0 ? "text-[var(--rose-ink)]" : ""}>ඉතිරිය {rs(Math.max(0, balance))}</strong>
              </p>
              {invoice.payments.length > 0 && (
                <ul className="mt-3 divide-y divide-[var(--border)]">
                  {invoice.payments.map((p) => (
                    <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2">
                      <span>{p.kind === "refund" ? "↩️ Refund" : "💵"} {methodLabel(p.method)}
                        <span className="block text-sm text-[var(--dim)]">{p.ref} · {new Date(p.createdAt).toLocaleString("en-GB")}{p.note ? ` · ${p.note}` : ""}</span>
                      </span>
                      <strong className={p.kind === "refund" ? "text-[var(--rose-ink)]" : ""}>
                        {p.kind === "refund" ? "− " : ""}{rs(p.amountCents)}
                      </strong>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Field label="මුදල (රු.)">
                  <input aria-label="ගෙවීමේ මුදල" inputMode="decimal" value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value.replace(/[^0-9.]/g, ""))} className={inputCls} placeholder="0.00" />
                </Field>
                <Field label="ක්‍රමය">
                  <select aria-label="ගෙවීමේ ක්‍රමය" value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as PaymentMethod)} className={inputCls}>
                    {PAYMENT_METHODS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                  </select>
                </Field>
                <Field label="වර්ගය">
                  <select aria-label="ගෙවීමේ වර්ගය" value={payKind}
                    onChange={(e) => setPayKind(e.target.value as "payment" | "refund")} className={inputCls}>
                    <option value="payment">ගෙවීමක්</option>
                    <option value="refund">Refund (ආපසු දීම)</option>
                  </select>
                </Field>
                <Field label="සටහන">
                  <input {...FIELDS.recordPayment.note} aria-label="ගෙවීමේ සටහන" value={payNote}
                    onChange={(e) => setPayNote(e.target.value)} className={inputCls} />
                </Field>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {balance > 0 && (
                  <button type="button" className={ghostCls}
                    onClick={() => setPayAmount((balance / 100).toFixed(2))}>ඉතිරියම දාන්න ({rs(balance)})</button>
                )}
                <button type="button" disabled={payment.isPending || toCents(payAmount) <= 0}
                  onClick={() => payment.mutate()} className={btnCls}>ගෙවීම සටහන් කරන්න</button>
              </div>
            </section>
          )}

          {invoice.kind === "invoice" && invoice.status === "finalized" && (
            <section className={cardCls}>
              <h4 className="font-display text-lg font-bold">↩️ Sales Return</h4>
              {invoice.returns.length > 0 && (
                <ul className="mt-2 divide-y divide-[var(--border)]">
                  {invoice.returns.map((r) => (
                    <li key={r.id} className="py-2">
                      <strong>{r.itemName}</strong> × {qtyFmt(r.qtyMilli)} · {rs(r.amountCents)}
                      <span className="block text-sm text-[var(--dim)]">
                        {r.reason} · {new Date(r.createdAt).toLocaleDateString("en-GB")} · {r.restocked ? "තොගයට දැම්මා" : "තොගයට දැම්මේ නැහැ"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 grid gap-2">
                <Field label="අයිතමය">
                  <select aria-label="Return අයිතමය" value={retItemId ?? ""}
                    onChange={(e) => setRetItemId(e.target.value ? Number(e.target.value) : null)} className={inputCls}>
                    <option value="">— තෝරන්න —</option>
                    {invoice.items.map((i) => (
                      <option key={i.id} value={i.id}>{i.nameSi} × {qtyFmt(i.qtyMilli)} ({rs(i.lineTotalCents)})</option>
                    ))}
                  </select>
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="ප්‍රමාණය">
                    <input aria-label="Return ප්‍රමාණය" inputMode="decimal" value={retQty}
                      onChange={(e) => setRetQty(e.target.value.replace(/[^0-9.]/g, ""))} className={inputCls} />
                  </Field>
                  <Field label="මුදල (රු.)">
                    <input aria-label="Return මුදල" inputMode="decimal" value={retAmount}
                      onChange={(e) => setRetAmount(e.target.value.replace(/[^0-9.]/g, ""))} className={inputCls} placeholder="0.00" />
                  </Field>
                </div>
                <Field label="හේතුව *">
                  <input {...FIELDS.createReturn.reason} aria-label="Return හේතුව" value={retReason}
                    onChange={(e) => setRetReason(e.target.value)} className={inputCls}
                    placeholder="හානි වුණා / වැරදි මල / වෙනත්" />
                </Field>
                <label className="flex items-center gap-2 font-medium">
                  <input type="checkbox" checked={retRestock} onChange={(e) => setRetRestock(e.target.checked)} className="h-5 w-5 accent-[#16382A]" />
                  මල් තවම විකුණන්න පුළුවන් — තොගයට ආපසු දාන්න
                </label>
                <label className="flex items-center gap-2 font-medium">
                  <input type="checkbox" checked={retRefund} onChange={(e) => setRetRefund(e.target.checked)} className="h-5 w-5 accent-[#16382A]" />
                  මුදල දැන්ම ආපසු දුන්නා (Refund)
                </label>
                <button type="button" disabled={doReturn.isPending || !retItemId || !retReason.trim()}
                  onClick={() => doReturn.mutate()} className={btnCls}>Return එක සටහන් කරන්න</button>
              </div>
            </section>
          )}

          {invAudit.length > 0 && (
            <section className={cardCls}>
              <h4 className="font-display text-lg font-bold">📜 ඉතිහාසය (Audit Trail)</h4>
              <ul className="mt-2 divide-y divide-[var(--border)] text-sm">
                {invAudit.map((a) => (
                  <li key={a.id} className="py-2">
                    <strong>{a.action}</strong> · {a.detail}
                    <span className="block text-[var(--dim)]">{new Date(a.createdAt).toLocaleString("en-GB")} · {a.createdBy}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
