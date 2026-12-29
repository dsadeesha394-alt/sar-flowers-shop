import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { actionFields } from "./fields";
import type { Actions } from "../server/src/actions";

const FIELDS = actionFields<typeof Actions>();
import { imgOf, type Bouquet, type Grade, type Product } from "./App";
import { rs, qtyFmt } from "./billingPdf";
import {
  CUSTOMER_TYPES, PAYMENT_METHODS, btnCls, cardCls, centsToInput, ghostCls,
  inputCls, labelCls, toCents, validSlPhoneClient,
  type BillCustomer, type CustomerType, type Invoice, type PaymentMethod,
} from "./billingShared";

type Batch = { id: number; batchRef: string; productId: number; supplier: string; qty: number; unit: string; grade: string };

type Line = {
  key: string;
  productId: number | null; variantId: number | null; bouquetId: number | null; gradeId: number | null;
  batchRef: string; nameSi: string; nameEn: string; colour: string; variety: string;
  quality: string; unit: string; qty: string;
  originalCents: number | null; price: string; customReason: string;
  discountMode: "fixed" | "percent"; discountValue: string;
  imageKey: string | null; imageUrl: string | null; stock: number | null;
};

let lineSeq = 0;
const newKey = () => `line-${++lineSeq}-${Date.now()}`;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className={labelCls}>{label}</span>{children}</label>;
}

const CUSTOM_REASONS = [
  "Special customer price", "Wholesale negotiation", "Bulk purchase",
  "Customer discount", "Product condition", "Other",
];

export function BillEditor({ products, bouquets, grades, batches, customers, settings, kind, initial, presetCustomer, posMode, onSaved, onCancel }: {
  products: Product[]; bouquets: Bouquet[]; grades: Grade[]; batches: Batch[];
  customers: BillCustomer[]; settings: Record<string, string>;
  kind: "invoice" | "quotation"; initial: Invoice | null;
  presetCustomer: BillCustomer | null; posMode: boolean;
  onSaved: (id: number, ref: string) => void; onCancel: () => void;
}) {
  const qc = useQueryClient();
  const isCorrection = initial?.status === "finalized";
  const [customerId, setCustomerId] = useState<number | null>(initial?.customerId ?? presetCustomer?.id ?? null);
  const [custType, setCustType] = useState<CustomerType>((initial?.customerType ?? presetCustomer?.customerType ?? "walkin") as CustomerType);
  const [custName, setCustName] = useState(initial?.customerName ?? presetCustomer?.name ?? "");
  const [custPhone, setCustPhone] = useState(initial?.customerPhone ?? presetCustomer?.phone ?? "");
  const [custWhatsapp, setCustWhatsapp] = useState(initial?.customerWhatsapp ?? presetCustomer?.whatsapp ?? "");
  const [custAddress, setCustAddress] = useState(initial?.customerAddress ?? presetCustomer?.address ?? "");
  const [saveCustomer, setSaveCustomer] = useState(false);
  const [custSearch, setCustSearch] = useState("");
  const [lines, setLines] = useState<Line[]>(() => (initial?.items ?? []).map((i) => ({
    key: newKey(), productId: i.productId, variantId: i.variantId, bouquetId: i.bouquetId,
    gradeId: null, batchRef: i.batchRef, nameSi: i.nameSi, nameEn: i.nameEn,
    colour: i.colour, variety: i.variety, quality: i.quality, unit: i.unit,
    qty: qtyFmt(i.qtyMilli), originalCents: i.originalUnitPriceCents,
    price: centsToInput(i.finalUnitPriceCents), customReason: i.customReason,
    discountMode: "fixed", discountValue: i.lineDiscountCents ? centsToInput(i.lineDiscountCents) : "",
    imageKey: i.imageKey, imageUrl: i.imageUrl, stock: null,
  })));
  const [search, setSearch] = useState("");
  const [invDiscountMode, setInvDiscountMode] = useState<"fixed" | "percent">("fixed");
  const [invDiscount, setInvDiscount] = useState(initial?.invoiceDiscountCents ? centsToInput(initial.invoiceDiscountCents) : "");
  const [delivery, setDelivery] = useState(initial?.deliveryCents ? centsToInput(initial.deliveryCents) : "");
  const [packaging, setPackaging] = useState(initial?.packagingCents ? centsToInput(initial.packagingCents) : "");
  const [other, setOther] = useState(initial?.otherChargesCents ? centsToInput(initial.otherChargesCents) : "");
  const [roundTo, setRoundTo] = useState<"none" | "rupee" | "ten">("none");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [validity, setValidity] = useState(initial?.validityDate ?? "");
  const [quotationStatus, setQuotationStatus] = useState<"draft" | "sent" | "accepted" | "rejected">(
    initial && ["draft", "sent", "accepted", "rejected"].includes(initial.status)
      ? (initial.status as "draft" | "sent" | "accepted" | "rejected") : "draft");
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<PaymentMethod>((settings.billingDefaultPayment as PaymentMethod) || "cash");
  const [tendered, setTendered] = useState("");
  const [correctionReason, setCorrectionReason] = useState("");
  const [error, setError] = useState("");
  const [manualName, setManualName] = useState("");

  const taxPercent = Number(settings.billingTaxPercent) || 0;

  const lineCalc = (l: Line) => {
    const qty = Number(l.qty) || 0;
    const priceCents = toCents(l.price);
    const gross = Math.round(qty * priceCents);
    const discount = l.discountMode === "percent"
      ? Math.round(gross * (Number(l.discountValue) || 0) / 100)
      : toCents(l.discountValue);
    return { qty, priceCents, gross, discount: Math.min(discount, gross), total: gross - Math.min(discount, gross) };
  };
  const totals = useMemo(() => {
    const subtotal = lines.reduce((s, l) => s + lineCalc(l).total, 0);
    const lineDiscounts = lines.reduce((s, l) => s + lineCalc(l).discount, 0);
    const invDisc = invDiscountMode === "percent"
      ? Math.round(subtotal * (Number(invDiscount) || 0) / 100) : toCents(invDiscount);
    const charges = toCents(delivery) + toCents(packaging) + toCents(other);
    const tax = taxPercent > 0 ? Math.round((subtotal - invDisc) * taxPercent / 100) : 0;
    let grand = subtotal - invDisc + charges + tax;
    let rounding = 0;
    if (roundTo !== "none") {
      const step = roundTo === "rupee" ? 100 : 1000;
      const rounded = Math.round(grand / step) * step;
      rounding = rounded - grand;
      grand = rounded;
    }
    return { subtotal, lineDiscounts, invDisc, charges, tax, rounding, grand };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, invDiscount, invDiscountMode, delivery, packaging, other, roundTo, taxPercent]);

  const defaultPriceCents = (p: Product, variantId: number | null, gradeId: number | null): number | null => {
    const wholesale = custType === "wholesale" || custType === "business";
    if (gradeId) {
      const g = grades.find((x) => x.id === gradeId);
      const gp = wholesale ? (g?.wholesalePriceLkr ?? g?.retailPriceLkr) : g?.retailPriceLkr;
      if (gp != null) return gp * 100;
    }
    const v = p.variants.find((x) => x.id === variantId);
    if (v?.priceLkr != null) return v.priceLkr * 100;
    const price = wholesale ? (p.wholesalePriceLkr ?? p.priceLkr) : p.priceLkr;
    return price != null ? price * 100 : null;
  };

  const addProduct = (p: Product) => {
    const v = p.variants.find((x) => x.active) ?? null;
    const original = defaultPriceCents(p, v?.id ?? null, null);
    setLines((cur) => [...cur, {
      key: newKey(), productId: p.id, variantId: v?.id ?? null, bouquetId: null, gradeId: null,
      batchRef: "", nameSi: p.nameSi, nameEn: p.nameEn,
      colour: v?.nameSi ?? "", variety: "", quality: p.grade || "", unit: p.unitSi,
      qty: "1", originalCents: original, price: original != null ? centsToInput(original) : "",
      customReason: "", discountMode: "fixed", discountValue: "",
      imageKey: v?.imageKey ?? p.imageKey, imageUrl: v?.imageUrl ?? p.imageUrl,
      stock: v?.stock ?? p.stock,
    }]);
  };
  const addBouquet = (b: Bouquet) => {
    setLines((cur) => [...cur, {
      key: newKey(), productId: null, variantId: null, bouquetId: b.id, gradeId: null,
      batchRef: "", nameSi: b.nameSi, nameEn: b.nameEn, colour: "", variety: b.occasionSi,
      quality: "", unit: "කළඹක්", qty: "1",
      originalCents: b.priceLkr != null ? b.priceLkr * 100 : null,
      price: b.priceLkr != null ? String(b.priceLkr) : "",
      customReason: "", discountMode: "fixed", discountValue: "",
      imageKey: null, imageUrl: b.imageUrl, stock: null,
    }]);
  };
  const addManual = () => {
    if (!manualName.trim()) return;
    setLines((cur) => [...cur, {
      key: newKey(), productId: null, variantId: null, bouquetId: null, gradeId: null,
      batchRef: "", nameSi: manualName.trim(), nameEn: "", colour: "", variety: "",
      quality: "", unit: "", qty: "1", originalCents: null, price: "",
      customReason: "", discountMode: "fixed", discountValue: "",
      imageKey: null, imageUrl: null, stock: null,
    }]);
    setManualName("");
  };
  const setLine = (key: string, patch: Partial<Line>) =>
    setLines((cur) => cur.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const filteredProducts = products.filter((p) => p.active &&
    (!search || `${p.nameSi} ${p.nameEn}`.toLowerCase().includes(search.toLowerCase())));
  const custMatches = custSearch
    ? customers.filter((c) => `${c.name} ${c.phone}`.toLowerCase().includes(custSearch.toLowerCase())).slice(0, 6)
    : [];

  const save = useMutation({
    mutationFn: (finalize: boolean) => api.saveInvoice({
      id: initial?.id ?? null, kind, finalize, quotationStatus,
      correctionReason: isCorrection ? correctionReason.trim() : "",
      customerId, saveCustomer,
      customerName: custName.trim(), customerPhone: custPhone.trim(),
      customerWhatsapp: custWhatsapp.trim(), customerAddress: custAddress.trim(),
      customerType: custType,
      items: lines.map((l) => ({
        productId: l.productId, variantId: l.variantId, bouquetId: l.bouquetId, gradeId: l.gradeId,
        batchRef: l.batchRef, nameSi: l.nameSi, nameEn: l.nameEn, colour: l.colour,
        variety: l.variety, quality: l.quality, unit: l.unit,
        qtyMilli: Math.round((Number(l.qty) || 0) * 1000),
        finalUnitPriceCents: toCents(l.price),
        customReason: l.customReason,
        lineDiscountCents: lineCalc(l).discount,
        imageKey: l.imageKey,
      })),
      invoiceDiscountCents: totals.invDisc,
      deliveryCents: toCents(delivery), packagingCents: toCents(packaging),
      otherChargesCents: toCents(other), roundingCents: totals.rounding, taxCents: totals.tax,
      notes: notes.trim(), validityDate: validity,
      initialPayment: finalize && toCents(payAmount) > 0
        ? { amountCents: Math.min(toCents(payAmount), totals.grand), method: payMethod } : null,
    }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["billing"] });
      qc.invalidateQueries({ queryKey: ["admin"] });
      qc.invalidateQueries({ queryKey: ["shop"] });
      onSaved(r.id, r.ref);
    },
    onError: (e) => setError(e instanceof Error ? e.message : "සුරකින්න බැරි වුණා."),
  });

  const validate = (finalize: boolean): boolean => {
    setError("");
    if (lines.length === 0) { setError("අයිතමයක්වත් දාන්න."); return false; }
    for (const l of lines) {
      if (!(Number(l.qty) > 0)) { setError(`${l.nameSi}: ප්‍රමාණය දාන්න.`); return false; }
      if (l.price.trim() === "") { setError(`${l.nameSi}: ඒකක මිල දාන්න (මිල දාලා නැති මලකට මේ බිලට මිලක් දාන්න).`); return false; }
      if (l.originalCents != null && toCents(l.price) !== l.originalCents && !l.customReason) {
        setError(`${l.nameSi}: CUSTOM PRICE එකට හේතුව තෝරන්න.`); return false;
      }
      if (finalize && l.stock != null && Number(l.qty) > l.stock) {
        setError(`${l.nameSi}: තොගය ${l.stock} යි, ඊට වඩා විකුණන්න බැහැ.`); return false;
      }
    }
    if (custPhone && !validSlPhoneClient(custPhone)) { setError("දුරකථන අංකය වැරදියි. උදා: 071 413 8877 හෝ +94 71 413 8877"); return false; }
    if (custWhatsapp && !validSlPhoneClient(custWhatsapp)) { setError("WhatsApp අංකය වැරදියි. උදා: +94 71 946 2424"); return false; }
    if (isCorrection && !correctionReason.trim()) { setError("නිවැරදි කිරීමට හේතුව දාන්න."); return false; }
    if (totals.grand < 0) { setError("එකතුව වැරදියි."); return false; }
    return true;
  };
  const submit = (finalize: boolean) => { if (validate(finalize)) save.mutate(finalize); };

  const change = toCents(tendered) - totals.grand;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
      <div className="grid content-start gap-5">
        {/* Customer */}
        <section className={cardCls}>
          <h3 className="font-display text-xl font-bold">👤 පාරිභෝගිකයා (Customer)</h3>
          <div className="relative mt-3">
            <input aria-label="සුරකින ලද පාරිභෝගිකයෙක් හොයන්න" placeholder="🔍 නමෙන් හෝ අංකයෙන් හොයන්න…"
              value={custSearch} onChange={(e) => setCustSearch(e.target.value)} className={inputCls} />
            {custMatches.length > 0 && (
              <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-2xl bg-[var(--surface)] shadow-lg ring-1 ring-[var(--border)]">
                {custMatches.map((c) => (
                  <button key={c.id} type="button" className="block w-full px-4 py-2.5 text-left hover:bg-[var(--bg)]"
                    onClick={() => {
                      setCustomerId(c.id); setCustName(c.name); setCustPhone(c.phone);
                      setCustWhatsapp(c.whatsapp); setCustAddress(c.address);
                      setCustType(c.customerType as CustomerType); setCustSearch("");
                    }}>
                    <strong>{c.name}</strong> <span className="text-[var(--dim)]">{c.phone}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="පාරිභෝගික වර්ගය">
              <select aria-label="පාරිභෝගික වර්ගය" value={custType}
                onChange={(e) => setCustType(e.target.value as CustomerType)} className={inputCls}>
                {CUSTOMER_TYPES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </Field>
            <Field label="නම"><input {...FIELDS.saveInvoice.customerName} aria-label="පාරිභෝගික නම" value={custName} onChange={(e) => { setCustName(e.target.value); setCustomerId(null); }} className={inputCls} placeholder="Walk-in නම් හිස් තියන්න පුළුවන්" /></Field>
            <Field label="දුරකථනය"><input {...FIELDS.saveInvoice.customerPhone} aria-label="දුරකථනය" inputMode="tel" value={custPhone} onChange={(e) => setCustPhone(e.target.value)} className={inputCls} placeholder="071 413 8877" /></Field>
            <Field label="WhatsApp අංකය"><input {...FIELDS.saveInvoice.customerWhatsapp} aria-label="WhatsApp අංකය" inputMode="tel" value={custWhatsapp} onChange={(e) => setCustWhatsapp(e.target.value)} className={inputCls} placeholder="+94 71 946 2424" /></Field>
            <div className="sm:col-span-2">
              <Field label="ලිපිනය"><input {...FIELDS.saveInvoice.customerAddress} aria-label="ලිපිනය" value={custAddress} onChange={(e) => setCustAddress(e.target.value)} className={inputCls} /></Field>
            </div>
          </div>
          {!customerId && custName.trim() && (
            <label className="mt-3 flex items-center gap-2 font-medium">
              <input type="checkbox" checked={saveCustomer} onChange={(e) => setSaveCustomer(e.target.checked)} className="h-5 w-5 accent-[#16382A]" />
              මේ පාරිභෝගිකයා සුරකින්න (ඊළඟ වතාවට හොයාගන්න)
            </label>
          )}
          {customerId && <p className="mt-2 text-sm font-medium text-[var(--botanical)] dark:text-[var(--gold-soft)]">✓ සුරකින ලද පාරිභෝගිකයෙක් තෝරලා</p>}
        </section>

        {/* Product picker */}
        <section className={cardCls}>
          <h3 className="font-display text-xl font-bold">{posMode ? "🌸 POS — මල් තෝරන්න" : "🌸 මල් / අයිතම තෝරන්න"}</h3>
          <input aria-label="මල් හොයන්න" placeholder="🔍 මලේ නම හොයන්න…" value={search}
            onChange={(e) => setSearch(e.target.value)} className={`${inputCls} mt-3`} />
          <div className={`mt-3 grid gap-2 ${posMode ? "grid-cols-3 sm:grid-cols-4" : "grid-cols-2 sm:grid-cols-3"}`}>
            {filteredProducts.map((p) => {
              const img = imgOf(p.imageUrl, p.imageKey);
              const price = defaultPriceCents(p, p.variants.find((v) => v.active)?.id ?? null, null);
              return (
                <button key={p.id} type="button" onClick={() => addProduct(p)}
                  className="overflow-hidden rounded-2xl text-left ring-1 ring-[var(--border)] transition hover:ring-2 hover:ring-[var(--gold)]">
                  {img
                    ? <img src={img} alt={p.nameSi} className={`${posMode ? "h-24" : "h-20"} w-full object-cover`} loading="lazy" />
                    : <span className="flex h-20 items-center justify-center bg-[var(--sage)] text-2xl" aria-hidden>✿</span>}
                  <span className="block px-2.5 py-2">
                    <span className="block truncate font-semibold">{p.nameSi}</span>
                    <span className="block text-sm text-[var(--dim)]">
                      {price != null ? rs(price) : "මිල දාලා නැහැ"} · {p.stock != null ? `තොගය ${p.stock}` : p.stockStatus === "out" ? "තොග නැත" : "තොගය —"}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          {bouquets.length > 0 && (
            <>
              <h4 className="mt-4 font-display text-lg font-bold">💐 මල් කළඹ</h4>
              <div className="mt-2 flex flex-wrap gap-2">
                {bouquets.filter((b) => b.active).map((b) => (
                  <button key={b.id} type="button" onClick={() => addBouquet(b)} className={ghostCls}>
                    + {b.nameSi}{b.priceLkr != null ? ` · ${rs(b.priceLkr * 100)}` : ""}
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="mt-4 flex gap-2">
            <input aria-label="අතින් දාන අයිතමය" placeholder="✍️ වෙනත් අයිතමයක් (custom bouquet, සැරසිලි…)"
              value={manualName} onChange={(e) => setManualName(e.target.value)} className={inputCls} />
            <button type="button" onClick={addManual} className={`${ghostCls} shrink-0`}>+ දාන්න</button>
          </div>
        </section>

        {/* Lines */}
        <section className={cardCls}>
          <h3 className="font-display text-xl font-bold">🧾 බිලේ අයිතම ({lines.length})</h3>
          {lines.length === 0 && <p className="mt-2 text-[var(--dim)]">උඩින් මලක් තෝරන්න.</p>}
          <div className="mt-3 grid gap-3">
            {lines.map((l) => {
              const calc = lineCalc(l);
              const isCustom = l.originalCents != null && toCents(l.price) !== l.originalCents && l.price.trim() !== "";
              const product = products.find((p) => p.id === l.productId);
              const img = imgOf(l.imageUrl, l.imageKey);
              return (
                <div key={l.key} className="rounded-2xl bg-[var(--bg)] p-3 ring-1 ring-[var(--border)]">
                  <div className="flex items-center gap-3">
                    {img
                      ? <img src={img} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                      : <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[var(--sage)]" aria-hidden>✿</span>}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-lg font-bold">{l.nameSi}
                        {isCustom && <span className="ml-2 rounded-full bg-[var(--champagne)] px-2 py-0.5 text-xs font-bold text-[#131914]">CUSTOM PRICE</span>}
                      </p>
                      <p className="text-sm text-[var(--dim)]">
                        {l.originalCents != null
                          ? <>සාමාන්‍ය මිල {rs(l.originalCents)}{isCustom && <> → <strong className="text-[var(--rose-ink)]">{rs(toCents(l.price))}</strong> (වෙනස {rs(Math.abs(l.originalCents - toCents(l.price)) * calc.qty)})</>}</>
                          : "සාමාන්‍ය මිලක් දාලා නැහැ — මේ බිලට මිල දාන්න"}
                        {l.stock != null && <> · තොගය {l.stock}</>}
                      </p>
                    </div>
                    <strong className="shrink-0 text-lg">{rs(calc.total)}</strong>
                    <button type="button" aria-label={`${l.nameSi} අයින් කරන්න`}
                      onClick={() => setLines((cur) => cur.filter((x) => x.key !== l.key))}
                      className="shrink-0 rounded-full px-2.5 py-1 text-[var(--rose-ink)] ring-1 ring-[var(--border)]">✕</button>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {product && product.variants.length > 0 && (
                      <Field label="පාට / වර්ගය">
                        <select aria-label={`${l.nameSi} පාට`} value={l.variantId ?? ""}
                          onChange={(e) => {
                            const vid = e.target.value ? Number(e.target.value) : null;
                            const v = product.variants.find((x) => x.id === vid);
                            const original = defaultPriceCents(product, vid, l.gradeId);
                            setLine(l.key, {
                              variantId: vid, colour: v?.nameSi ?? "",
                              imageKey: v?.imageKey ?? product.imageKey, imageUrl: v?.imageUrl ?? product.imageUrl,
                              stock: v?.stock ?? product.stock, originalCents: original,
                              price: original != null ? centsToInput(original) : l.price, customReason: "",
                            });
                          }} className={inputCls}>
                          <option value="">—</option>
                          {product.variants.map((v) => <option key={v.id} value={v.id}>{v.nameSi}</option>)}
                        </select>
                      </Field>
                    )}
                    {product && grades.length > 0 && (
                      <Field label="ගුණාත්මකභාවය">
                        <select aria-label={`${l.nameSi} ගුණාත්මකභාවය`} value={l.gradeId ?? ""}
                          onChange={(e) => {
                            const gid = e.target.value ? Number(e.target.value) : null;
                            const g = grades.find((x) => x.id === gid);
                            const original = defaultPriceCents(product, l.variantId, gid);
                            setLine(l.key, {
                              gradeId: gid, quality: g?.nameSi ?? "", originalCents: original,
                              price: original != null ? centsToInput(original) : l.price, customReason: "",
                            });
                          }} className={inputCls}>
                          <option value="">—</option>
                          {grades.filter((g) => g.active).map((g) => <option key={g.id} value={g.id}>{g.nameSi}</option>)}
                        </select>
                      </Field>
                    )}
                    {product && batches.some((b) => b.productId === product.id) && (
                      <Field label="Batch">
                        <select aria-label={`${l.nameSi} batch`} value={l.batchRef}
                          onChange={(e) => setLine(l.key, { batchRef: e.target.value })} className={inputCls}>
                          <option value="">—</option>
                          {batches.filter((b) => b.productId === product.id).map((b) => (
                            <option key={b.id} value={b.batchRef}>{b.batchRef}{b.supplier ? ` · ${b.supplier}` : ""}</option>
                          ))}
                        </select>
                      </Field>
                    )}
                    <Field label="ඒකකය">
                      <input aria-label={`${l.nameSi} ඒකකය`} value={l.unit}
                        onChange={(e) => setLine(l.key, { unit: e.target.value })} className={inputCls} placeholder="මලක් / මිටියක්" />
                    </Field>
                    <Field label="ප්‍රමාණය">
                      <div className="flex items-center gap-1">
                        <button type="button" aria-label={`${l.nameSi} ප්‍රමාණය අඩු කරන්න`} className="h-11 w-10 shrink-0 rounded-xl ring-1 ring-[var(--border)]"
                          onClick={() => setLine(l.key, { qty: String(Math.max(0, (Number(l.qty) || 0) - 1)) })}>−</button>
                        <input aria-label={`${l.nameSi} ප්‍රමාණය`} inputMode="decimal" value={l.qty}
                          onChange={(e) => setLine(l.key, { qty: e.target.value.replace(/[^0-9.]/g, "") })} className={`${inputCls} text-center`} />
                        <button type="button" aria-label={`${l.nameSi} ප්‍රමාණය වැඩි කරන්න`} className="h-11 w-10 shrink-0 rounded-xl ring-1 ring-[var(--border)]"
                          onClick={() => setLine(l.key, { qty: String((Number(l.qty) || 0) + 1) })}>+</button>
                      </div>
                    </Field>
                    <Field label="ඒකක මිල (රු.) — මේ බිලට විතරක් වෙනස් කරන්න පුළුවන්">
                      <input aria-label={`${l.nameSi} ඒකක මිල`} inputMode="decimal" value={l.price}
                        onChange={(e) => setLine(l.key, { price: e.target.value.replace(/[^0-9.]/g, "") })}
                        className={`${inputCls} ${isCustom ? "ring-2 ring-[var(--champagne)]" : ""}`} placeholder="0.00" />
                    </Field>
                    <Field label="වට්ටම">
                      <div className="flex gap-1">
                        <input aria-label={`${l.nameSi} වට්ටම`} inputMode="decimal" value={l.discountValue}
                          onChange={(e) => setLine(l.key, { discountValue: e.target.value.replace(/[^0-9.]/g, "") })} className={inputCls} placeholder="0" />
                        <select aria-label={`${l.nameSi} වට්ටම් වර්ගය`} value={l.discountMode}
                          onChange={(e) => setLine(l.key, { discountMode: e.target.value as "fixed" | "percent" })}
                          className="h-11 shrink-0 rounded-xl bg-[var(--surface)] px-2 ring-1 ring-[var(--border)]">
                          <option value="fixed">රු.</option>
                          <option value="percent">%</option>
                        </select>
                      </div>
                    </Field>
                  </div>
                  {isCustom && (
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      <Field label="CUSTOM PRICE හේතුව *">
                        <select aria-label={`${l.nameSi} custom price හේතුව`}
                          value={CUSTOM_REASONS.includes(l.customReason) ? l.customReason : l.customReason ? "Other" : ""}
                          onChange={(e) => setLine(l.key, { customReason: e.target.value })} className={inputCls}>
                          <option value="">— හේතුව තෝරන්න —</option>
                          {CUSTOM_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                      </Field>
                      <Field label="හේතුව ලියන්න (අවශ්‍ය නම්)">
                        <input aria-label={`${l.nameSi} custom price සටහන`}
                          value={CUSTOM_REASONS.includes(l.customReason) ? "" : l.customReason}
                          onChange={(e) => setLine(l.key, { customReason: e.target.value })} className={inputCls} />
                      </Field>
                      <p className="text-sm text-[var(--rose-ink)] sm:col-span-2">
                        ⚠️ මේ මිල මේ බිලට විතරයි. සාමාන්‍ය මිල {l.originalCents != null ? rs(l.originalCents) : ""} වෙනස් වෙන්නේ නැහැ.
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Charges */}
        <section className={cardCls}>
          <h3 className="font-display text-xl font-bold">💰 වට්ටම් සහ අමතර ගාස්තු</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="බිල් වට්ටම">
              <div className="flex gap-1">
                <input aria-label="බිල් වට්ටම" inputMode="decimal" value={invDiscount}
                  onChange={(e) => setInvDiscount(e.target.value.replace(/[^0-9.]/g, ""))} className={inputCls} placeholder="0" />
                <select aria-label="බිල් වට්ටම් වර්ගය" value={invDiscountMode}
                  onChange={(e) => setInvDiscountMode(e.target.value as "fixed" | "percent")}
                  className="h-11 shrink-0 rounded-xl bg-[var(--bg)] px-2 ring-1 ring-[var(--border)]">
                  <option value="fixed">රු.</option>
                  <option value="percent">%</option>
                </select>
              </div>
            </Field>
            <Field label="Delivery ගාස්තුව (රු.)"><input aria-label="Delivery ගාස්තුව" inputMode="decimal" value={delivery} onChange={(e) => setDelivery(e.target.value.replace(/[^0-9.]/g, ""))} className={inputCls} placeholder="0" /></Field>
            <Field label="Packaging ගාස්තුව (රු.)"><input aria-label="Packaging ගාස්තුව" inputMode="decimal" value={packaging} onChange={(e) => setPackaging(e.target.value.replace(/[^0-9.]/g, ""))} className={inputCls} placeholder="0" /></Field>
            <Field label="වෙනත් ගාස්තු (රු.)"><input aria-label="වෙනත් ගාස්තු" inputMode="decimal" value={other} onChange={(e) => setOther(e.target.value.replace(/[^0-9.]/g, ""))} className={inputCls} placeholder="0" /></Field>
            <Field label="Rounding">
              <select aria-label="Rounding" value={roundTo} onChange={(e) => setRoundTo(e.target.value as "none" | "rupee" | "ten")} className={inputCls}>
                <option value="none">නැහැ</option>
                <option value="rupee">ළඟම රුපියලට</option>
                <option value="ten">ළඟම රු. 10ට</option>
              </select>
            </Field>
            {kind === "quotation" && (
              <>
                <Field label="Quotation එක වලංගු දිනය"><input aria-label="වලංගු දිනය" type="date" value={validity} onChange={(e) => setValidity(e.target.value)} className={inputCls} /></Field>
                <Field label="Quotation තත්ත්වය">
                  <select aria-label="Quotation තත්ත්වය" value={quotationStatus}
                    onChange={(e) => setQuotationStatus(e.target.value as typeof quotationStatus)} className={inputCls}>
                    <option value="draft">Draft</option>
                    <option value="sent">Sent (යැව්වා)</option>
                    <option value="accepted">Accepted (පිළිගත්තා)</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </Field>
              </>
            )}
            <div className="sm:col-span-2">
              <Field label="සටහන"><input {...FIELDS.saveInvoice.notes} aria-label="බිලේ සටහන" value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} /></Field>
            </div>
          </div>
          {taxPercent > 0 && <p className="mt-2 text-sm text-[var(--dim)]">{settings.billingTaxName || "Tax"} {taxPercent}% එකතු වෙනවා: {rs(totals.tax)}</p>}
        </section>
      </div>

      {/* Summary / preview */}
      <aside className="grid content-start gap-5 lg:sticky lg:top-4">
        <section className={cardCls} aria-label="බිලේ සාරාංශය">
          <h3 className="font-display text-xl font-bold">{kind === "quotation" ? "Quotation" : "බිල"} — Live Preview</h3>
          <p className="mt-1 text-sm text-[var(--dim)]">
            {custName || "Walk-in Customer"}{custPhone ? ` · ${custPhone}` : ""}
          </p>
          <ul className="mt-3 grid gap-1.5 text-[15px]">
            {lines.map((l) => (
              <li key={l.key} className="flex justify-between gap-2">
                <span className="min-w-0 truncate">{l.nameSi}{l.colour ? ` (${l.colour})` : ""} × {l.qty || 0}
                  {l.originalCents != null && toCents(l.price) !== l.originalCents && l.price.trim() !== "" &&
                    <span className="ml-1 rounded bg-[var(--champagne)] px-1 text-[11px] font-bold text-[#131914]">CUSTOM</span>}
                </span>
                <span className="shrink-0 font-medium">{rs(lineCalc(l).total)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 grid gap-1.5 border-t border-[var(--border)] pt-3">
            <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-medium">{rs(totals.subtotal)}</dd></div>
            {totals.lineDiscounts > 0 && <div className="flex justify-between text-[var(--dim)]"><dt>අයිතම වට්ටම්</dt><dd>− {rs(totals.lineDiscounts)}</dd></div>}
            {totals.invDisc > 0 && <div className="flex justify-between"><dt>වට්ටම</dt><dd>− {rs(totals.invDisc)}</dd></div>}
            {totals.charges > 0 && <div className="flex justify-between"><dt>අමතර ගාස්තු</dt><dd>{rs(totals.charges)}</dd></div>}
            {totals.tax > 0 && <div className="flex justify-between"><dt>{settings.billingTaxName || "Tax"}</dt><dd>{rs(totals.tax)}</dd></div>}
            {totals.rounding !== 0 && <div className="flex justify-between"><dt>Rounding</dt><dd>{totals.rounding < 0 ? "− " : ""}{rs(Math.abs(totals.rounding))}</dd></div>}
            <div className="flex justify-between border-t-2 border-[var(--gold)] pt-2 text-xl font-extrabold text-[var(--green)] dark:text-[var(--gold-soft)]">
              <dt>GRAND TOTAL</dt><dd>{rs(totals.grand)}</dd>
            </div>
          </dl>

          {kind === "invoice" && (
            <div className="mt-4 grid gap-3 rounded-2xl bg-[var(--bg)] p-3 ring-1 ring-[var(--border)]">
              <h4 className="font-display text-lg font-bold">💵 ගෙවීම (Payment)</h4>
              <div className="grid grid-cols-2 gap-2">
                <Field label="ගෙවන මුදල (රු.)">
                  <input aria-label="ගෙවන මුදල" inputMode="decimal" value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value.replace(/[^0-9.]/g, ""))} className={inputCls} placeholder="0.00" />
                </Field>
                <Field label="ක්‍රමය">
                  <select aria-label="ගෙවීමේ ක්‍රමය" value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as PaymentMethod)} className={inputCls}>
                    {PAYMENT_METHODS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                  </select>
                </Field>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={ghostCls} onClick={() => setPayAmount(centsToInput(totals.grand))}>සම්පූර්ණයෙන්ම ගෙව්වා</button>
                <button type="button" className={ghostCls} onClick={() => setPayAmount("")}>ගෙව්වේ නැහැ</button>
              </div>
              {posMode && (
                <>
                  <Field label="දුන්න මුදල (Cash tendered)">
                    <input aria-label="දුන්න මුදල" inputMode="decimal" value={tendered}
                      onChange={(e) => { setTendered(e.target.value.replace(/[^0-9.]/g, "")); setPayAmount(centsToInput(totals.grand)); }}
                      className={inputCls} placeholder="0.00" />
                  </Field>
                  {tendered && (
                    <p className={`text-lg font-bold ${change >= 0 ? "text-[var(--botanical)] dark:text-[var(--gold-soft)]" : "text-[var(--rose-ink)]"}`}>
                      {change >= 0 ? `ඉතිරි මුදල (Change): ${rs(change)}` : `තව ${rs(-change)} ඕනේ`}
                    </p>
                  )}
                </>
              )}
              {toCents(payAmount) > 0 && toCents(payAmount) < totals.grand && (
                <p className="font-semibold text-[var(--rose-ink)]">ඉතිරිය: {rs(totals.grand - toCents(payAmount))} (Partially Paid)</p>
              )}
            </div>
          )}

          {isCorrection && (
            <div className="mt-4">
              <Field label="නිවැරදි කිරීමට හේතුව *">
                <input {...FIELDS.saveInvoice.correctionReason} aria-label="නිවැරදි කිරීමට හේතුව" value={correctionReason}
                  onChange={(e) => setCorrectionReason(e.target.value)} className={inputCls}
                  placeholder="උදා: ප්‍රමාණය වැරදිලා තිබුණා" />
              </Field>
            </div>
          )}
          {error && <p role="alert" className="mt-3 font-semibold text-[var(--rose-ink)]">{error}</p>}
          <div className="mt-4 grid gap-2">
            {kind === "invoice" ? (
              <>
                <button type="button" disabled={save.isPending} onClick={() => submit(true)}
                  className={`${btnCls} py-3.5 text-lg`}>
                  {save.isPending ? "සුරකිමින්…" : isCorrection ? "✅ නිවැරදි කිරීම සුරකින්න" : posMode ? "✅ විකිණීම අවසන් කරන්න (Complete Sale)" : "✅ බිල අවසන් කරන්න (Finalize)"}
                </button>
                {!isCorrection && (
                  <button type="button" disabled={save.isPending} onClick={() => submit(false)} className={ghostCls}>
                    📝 Draft එකක් විදියට සුරකින්න (තොගය අඩු වෙන්නේ නැහැ)
                  </button>
                )}
              </>
            ) : (
              <button type="button" disabled={save.isPending} onClick={() => submit(false)}
                className={`${btnCls} py-3.5 text-lg`}>
                {save.isPending ? "සුරකිමින්…" : "💾 Quotation එක සුරකින්න"}
              </button>
            )}
            <button type="button" onClick={onCancel} className={ghostCls}>අවලංගු කරන්න</button>
          </div>
        </section>
      </aside>
    </div>
  );
}
