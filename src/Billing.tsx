import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { actionFields } from "./fields";
import type { Actions } from "../server/src/actions";

const FIELDS = actionFields<typeof Actions>();
import type { Bouquet, Grade, Product } from "./App";
import { BillEditor } from "./BillEditor";
import { InvoiceView } from "./InvoiceView";
import { downloadBlob, downloadReportPdf, qtyFmt, rs } from "./billingPdf";
import {
  CUSTOMER_TYPES, btnCls, cardCls, custTypeLabel, ghostCls, inputCls,
  invoiceStatusLabel, labelCls, methodLabel, paymentStatusLabel,
  type BillCustomer, type CustomerType, type Invoice,
} from "./billingShared";

type Batch = { id: number; batchRef: string; productId: number; supplier: string; qty: number; unit: string; grade: string };
type View = "new" | "invoices" | "pos" | "quotations" | "payments" | "customers" | "returns" | "reports" | "settings";

const MENU: { id: View; icon: string; label: string }[] = [
  { id: "new", icon: "🧾", label: "Create New Bill" },
  { id: "invoices", icon: "📚", label: "All Invoices" },
  { id: "pos", icon: "🖥️", label: "POS Counter" },
  { id: "quotations", icon: "📋", label: "Quotations" },
  { id: "payments", icon: "💵", label: "Payment Management" },
  { id: "customers", icon: "👥", label: "Customer Accounts" },
  { id: "returns", icon: "↩️", label: "Sales Returns" },
  { id: "reports", icon: "📊", label: "Daily Sales Report" },
  { id: "settings", icon: "⚙️", label: "Invoice Settings" },
];

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className={labelCls}>{label}</span>{children}</label>;
}

export function Billing({ products, bouquets, grades, batches }: {
  products: Product[]; bouquets: Bouquet[]; grades: Grade[]; batches: Batch[];
}) {
  const [view, setView] = useState<View>("new");
  const [editing, setEditing] = useState<Invoice | null>(null);
  const [viewingId, setViewingId] = useState<number | null>(null);
  const [presetCustomer, setPresetCustomer] = useState<BillCustomer | null>(null);
  const [editorSeq, setEditorSeq] = useState(0);
  const [newQuotation, setNewQuotation] = useState(false);
  const q = useQuery({ queryKey: ["billing"], queryFn: () => api.getBilling({}) });
  const data = q.data;

  const openEditor = (v: View, inv: Invoice | null, cust: BillCustomer | null = null) => {
    setEditing(inv); setPresetCustomer(cust); setViewingId(null); setView(v); setNewQuotation(false);
    setEditorSeq((s) => s + 1);
  };
  const onSaved = (id: number) => { setEditing(null); setNewQuotation(false); setViewingId(id); setView("invoices"); };

  const viewing = data?.invoices.find((i) => i.id === viewingId) ?? null;
  const todaySales = useMemo(() => {
    if (!data) return null;
    const today = new Date().toDateString();
    const rows = data.invoices.filter((i) => i.kind === "invoice" && i.status === "finalized"
      && new Date(i.finalizedAt ?? i.createdAt).toDateString() === today);
    return { count: rows.length, total: rows.reduce((s, i) => s + i.grandTotalCents, 0) };
  }, [data]);
  const unpaid = data?.invoices.filter((i) => i.kind === "invoice" && i.status === "finalized"
    && i.grandTotalCents - i.paidCents > 0) ?? [];

  return (
    <div className="mt-4 grid gap-5 lg:grid-cols-[240px_1fr]">
      <nav aria-label="Billing and POS" className="lg:sticky lg:top-4 lg:self-start">
        <p className="font-display px-1 text-lg font-extrabold tracking-wide text-[var(--green)] dark:text-[var(--gold-soft)]">
          🧾 BILLING &amp; POS
        </p>
        {/* Phone: icon-only buttons that wrap, so all nine fit without
            sideways scrolling or cut-off labels (owner request 2026-12-29).
            Wider screens keep the full labels; desktop keeps the sidebar. */}
        <div className="no-scrollbar mt-2 flex flex-wrap gap-2 pb-1 sm:-mx-4 sm:flex-nowrap sm:overflow-x-auto sm:px-4 lg:mx-0 lg:grid lg:overflow-visible lg:px-0">
          {MENU.map((m) => (
            <button key={m.id} type="button" aria-pressed={view === m.id && !viewing}
              aria-label={m.label} title={m.label}
              onClick={() => { if (m.id === "new" || m.id === "pos") openEditor(m.id, null); else { setView(m.id); setViewingId(null); setEditing(null); setNewQuotation(false); } }}
              className={`relative flex h-12 w-12 shrink-0 items-center justify-center whitespace-nowrap rounded-2xl text-[22px] font-semibold sm:h-auto sm:w-auto sm:justify-start sm:px-4 sm:py-3 sm:text-left sm:text-base lg:whitespace-normal ${
                view === m.id && !viewing
                  ? "bg-[var(--green)] text-[#F7F5EF] ring-2 ring-[var(--champagne)] sm:ring-0"
                  : "bg-[var(--surface)] ring-1 ring-[var(--border)]"}`}>
              <span aria-hidden="true">{m.icon}</span>
              <span className="ml-1.5 hidden sm:inline">{m.label}</span>
              {m.id === "payments" && unpaid.length > 0 && (
                <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-[var(--rose)] px-1 py-0.5 text-center text-[11px] font-bold leading-none text-white sm:static sm:ml-2 sm:px-2 sm:text-xs">{unpaid.length}</span>
              )}
            </button>
          ))}
        </div>
        {!viewing && (
          <p className="mt-2 text-lg font-extrabold sm:hidden" aria-live="polite">
            <span aria-hidden="true">{MENU.find((m) => m.id === view)?.icon}</span> {MENU.find((m) => m.id === view)?.label}
          </p>
        )}
        {todaySales && (
          <div className="mt-3 hidden rounded-2xl bg-[var(--surface)] p-4 ring-1 ring-[var(--border)] lg:block">
            <p className="text-sm font-semibold text-[var(--dim)]">අද විකුණුම් (Today)</p>
            <p className="font-display text-2xl font-extrabold">{rs(todaySales.total)}</p>
            <p className="text-sm text-[var(--dim)]">බිල් {todaySales.count}ක්</p>
            {unpaid.length > 0 && (
              <p className="mt-2 text-sm font-semibold text-[var(--rose-ink)]">
                නොගෙවූ ඉතිරිය: {rs(unpaid.reduce((s, i) => s + i.grandTotalCents - i.paidCents, 0))}
              </p>
            )}
          </div>
        )}
      </nav>

      <div className="min-w-0">
        {q.isPending && <p className="py-16 text-center text-lg">බිල් දත්ත පූරණය වෙමින්…</p>}
        {q.isError && (
          <div className="py-16 text-center">
            <p>බිල් දත්ත ගන්න බැරි වුණා.</p>
            <button type="button" onClick={() => q.refetch()} className={`${btnCls} mt-4`}>ආයෙත් උත්සාහ කරන්න</button>
          </div>
        )}
        {data && viewing && (
          <InvoiceView invoice={viewing} settings={data.settings} audit={data.audit}
            onBack={() => setViewingId(null)}
            onEdit={(inv) => openEditor(inv.kind === "quotation" ? "quotations" : "new", inv)}
            onConverted={(id) => { setViewingId(id); setView("invoices"); }} />
        )}
        {data && !viewing && (view === "new" || view === "pos") && (
          <BillEditor key={`${view}-${editorSeq}-${editing?.id ?? "new"}`}
            products={products} bouquets={bouquets} grades={grades} batches={batches}
            customers={data.customers} settings={data.settings}
            kind="invoice" initial={editing} presetCustomer={presetCustomer}
            posMode={view === "pos"} onSaved={onSaved}
            onCancel={() => { setEditing(null); setView("invoices"); }} />
        )}
        {data && !viewing && view === "quotations" && (
          (newQuotation || (editing && editing.kind === "quotation")) ? (
            <BillEditor key={`quo-${editorSeq}-${editing?.id ?? "new"}`}
              products={products} bouquets={bouquets} grades={grades} batches={batches}
              customers={data.customers} settings={data.settings}
              kind="quotation" initial={editing} presetCustomer={null}
              posMode={false} onSaved={onSaved}
              onCancel={() => { setEditing(null); setNewQuotation(false); }} />
          ) : (
            <QuotationsView invoices={data.invoices}
              onNew={() => { setEditing(null); setNewQuotation(true); setEditorSeq((s) => s + 1); }}
              onView={setViewingId} onEdit={(inv) => openEditor("quotations", inv)} />
          )
        )}
        {data && !viewing && view === "invoices" && (
          <InvoiceList invoices={data.invoices.filter((i) => i.kind === "invoice")}
            onView={setViewingId}
            onEdit={(inv) => openEditor("new", inv)}
            onNew={() => openEditor("new", null)} />
        )}
        {data && !viewing && view === "payments" && (
          <PaymentsView invoices={data.invoices} onView={setViewingId} />
        )}
        {data && !viewing && view === "customers" && (
          <CustomersView customers={data.customers} invoices={data.invoices}
            onView={setViewingId}
            onNewBill={(c) => openEditor("new", null, c)} />
        )}
        {data && !viewing && view === "returns" && (
          <ReturnsView invoices={data.invoices} onView={setViewingId} />
        )}
        {data && !viewing && view === "reports" && <ReportsView invoices={data.invoices} />}
        {data && !viewing && view === "settings" && <BillingSettings settings={data.settings} />}
      </div>
    </div>
  );
}

/* Quotation create: reuse editor with kind=quotation when editing is a fresh marker */
function QuotationsView({ invoices, onNew, onView, onEdit }: {
  invoices: Invoice[]; onNew: () => void; onView: (id: number) => void; onEdit: (inv: Invoice) => void;
}) {
  const qc = useQueryClient();
  const rows = invoices.filter((i) => i.kind === "quotation");
  const del = useMutation({
    mutationFn: (id: number) => api.deleteDraftInvoice({ id }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["billing"] }),
  });
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="font-display text-2xl font-bold">📋 Quotations ({rows.length})</h3>
        <button type="button" className={`${btnCls} ml-auto`} onClick={onNew}>➕ අලුත් Quotation එකක්</button>
      </div>
      <p className="text-[var(--dim)]">Quotation එකකින් තොගය අඩු වෙන්නේ නැහැ. පිළිගත්තම බිලක් කරලා, බිල අවසන් කළාම විතරයි තොගය අඩු වෙන්නේ.</p>
      {rows.length === 0 && <p className="text-[var(--dim)]">තවම quotations නැහැ.</p>}
      <div className="grid gap-3">
        {rows.map((inv) => (
          <article key={inv.id} className="rounded-2xl bg-[var(--surface)] p-4 shadow ring-1 ring-[var(--border)]">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="font-display text-lg">{inv.ref}</strong>
              <span className="rounded-full bg-[var(--sage)] px-2.5 py-0.5 text-sm font-semibold text-[var(--green)]">{invoiceStatusLabel[inv.status]}</span>
              <span className="text-sm text-[var(--dim)]">{new Date(inv.createdAt).toLocaleDateString("en-GB")}{inv.validityDate ? ` · වලංගුයි ${inv.validityDate}` : ""}</span>
              <strong className="ml-auto text-lg">{rs(inv.grandTotalCents)}</strong>
            </div>
            <p className="mt-1">{inv.customerName || "—"}{inv.customerPhone ? ` · ${inv.customerPhone}` : ""} · අයිතම {inv.items.length}ක්</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={ghostCls} onClick={() => onView(inv.id)}>බලන්න / යවන්න</button>
              {inv.status !== "converted" && (
                <button type="button" className={ghostCls} onClick={() => onEdit(inv)}>✏️ සංස්කරණය</button>
              )}
              {inv.status !== "converted" && (
                <button type="button" className="rounded-full px-4 py-2 font-semibold text-[var(--rose-ink)] ring-1 ring-[var(--rose)]"
                  onClick={() => del.mutate(inv.id)}>🗑 මකන්න</button>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function InvoiceList({ invoices, onView, onEdit, onNew }: {
  invoices: Invoice[]; onView: (id: number) => void; onEdit: (inv: Invoice) => void; onNew: () => void;
}) {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [payStatus, setPayStatus] = useState("all");
  const [custType, setCustType] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const del = useMutation({
    mutationFn: (id: number) => api.deleteDraftInvoice({ id }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["billing"] }),
  });
  const rows = invoices.filter((i) => {
    if (search && !`${i.ref} ${i.customerName} ${i.customerPhone}`.toLowerCase().includes(search.toLowerCase())) return false;
    if (status !== "all" && i.status !== status) return false;
    if (payStatus !== "all" && i.paymentStatus !== payStatus) return false;
    if (custType !== "all" && i.customerType !== custType) return false;
    const d = (i.finalizedAt ?? i.createdAt).slice(0, 10);
    if (from && d < from) return false;
    if (to && d > to) return false;
    return true;
  });
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="font-display text-2xl font-bold">📚 All Invoices ({rows.length})</h3>
        <button type="button" className={`${btnCls} ml-auto`} onClick={onNew}>➕ අලුත් බිලක්</button>
      </div>
      <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <input aria-label="බිල් හොයන්න" placeholder="🔍 අංකය / නම / දුරකථනය" value={search}
          onChange={(e) => setSearch(e.target.value)} className={inputCls} />
        <select aria-label="බිල් තත්ත්වය" value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls}>
          <option value="all">තත්ත්වය: ඔක්කොම</option>
          <option value="draft">Draft</option>
          <option value="finalized">Finalized</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select aria-label="ගෙවීම් තත්ත්වය" value={payStatus} onChange={(e) => setPayStatus(e.target.value)} className={inputCls}>
          <option value="all">ගෙවීම: ඔක්කොම</option>
          <option value="paid">Paid</option>
          <option value="partial">Partially Paid</option>
          <option value="unpaid">Unpaid</option>
          <option value="refunded">Refunded</option>
        </select>
        <select aria-label="පාරිභෝගික වර්ගය" value={custType} onChange={(e) => setCustType(e.target.value)} className={inputCls}>
          <option value="all">වර්ගය: ඔක්කොම</option>
          {CUSTOMER_TYPES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <input aria-label="සිට දිනය" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputCls} />
        <input aria-label="දක්වා දිනය" type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inputCls} />
      </div>
      {rows.length === 0 && <p className="text-[var(--dim)]">බිල් නැහැ.</p>}
      <div className="grid gap-3">
        {rows.map((inv) => {
          const balance = inv.grandTotalCents - inv.paidCents;
          return (
            <article key={inv.id} className="rounded-2xl bg-[var(--surface)] p-4 shadow ring-1 ring-[var(--border)]">
              <div className="flex flex-wrap items-center gap-2">
                <strong className="font-display text-lg">{inv.ref}</strong>
                <span className="rounded-full bg-[var(--sage)] px-2.5 py-0.5 text-sm font-semibold text-[var(--green)]">{invoiceStatusLabel[inv.status]}</span>
                <span className="rounded-full bg-[var(--champagne-tint)] px-2.5 py-0.5 text-sm font-semibold text-[#131914]">{paymentStatusLabel[inv.paymentStatus]}</span>
                <span className="text-sm text-[var(--dim)]">{new Date(inv.finalizedAt ?? inv.createdAt).toLocaleString("en-GB")}</span>
                <strong className="ml-auto text-lg">{rs(inv.grandTotalCents)}</strong>
              </div>
              <p className="mt-1">
                {inv.customerName || "Walk-in"}{inv.customerPhone ? ` · ${inv.customerPhone}` : ""} · {custTypeLabel(inv.customerType)}
                {balance > 0 && inv.status === "finalized" && <span className="font-semibold text-[var(--rose-ink)]"> · ඉතිරිය {rs(balance)}</span>}
              </p>
              <p className="text-sm text-[var(--dim)]">
                {inv.items.map((i) => `${i.nameSi} × ${qtyFmt(i.qtyMilli)}`).join(", ")}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className={ghostCls} onClick={() => onView(inv.id)}>බලන්න / PDF / WhatsApp</button>
                {inv.status !== "cancelled" && (
                  <button type="button" className={ghostCls} onClick={() => onEdit(inv)}>
                    ✏️ {inv.status === "finalized" ? "නිවැරදි කරන්න" : "සංස්කරණය"}
                  </button>
                )}
                {inv.status === "draft" && (
                  <button type="button" className="rounded-full px-4 py-2 font-semibold text-[var(--rose-ink)] ring-1 ring-[var(--rose)]"
                    onClick={() => del.mutate(inv.id)}>🗑 Draft එක මකන්න</button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function PaymentsView({ invoices, onView }: { invoices: Invoice[]; onView: (id: number) => void }) {
  const unpaid = invoices.filter((i) => i.kind === "invoice" && i.status === "finalized"
    && i.grandTotalCents - i.paidCents > 0);
  const allPayments = invoices.flatMap((i) => i.payments.map((p) => ({ ...p, invoice: i })))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const byMethod = (m: string) => allPayments
    .filter((p) => p.method === m)
    .reduce((s, p) => s + (p.kind === "refund" ? -p.amountCents : p.amountCents), 0);
  return (
    <div className="grid gap-5">
      <h3 className="font-display text-2xl font-bold">💵 Payment Management</h3>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(["cash", "bank", "card", "other"] as const).map((m) => (
          <div key={m} className="rounded-2xl bg-[var(--surface)] p-4 shadow ring-1 ring-[var(--border)]">
            <p className="font-semibold text-[var(--dim)]">{methodLabel(m)}</p>
            <p className="font-display text-2xl font-extrabold">{rs(byMethod(m))}</p>
          </div>
        ))}
      </div>
      <section className={cardCls}>
        <h4 className="font-display text-xl font-bold">🔴 නොගෙවූ / ඉතිරි තියෙන බිල් ({unpaid.length})</h4>
        {unpaid.length === 0 && <p className="mt-2 text-[var(--dim)]">ඉතිරි ගෙවීම් නැහැ. 🎉</p>}
        <ul className="mt-2 divide-y divide-[var(--border)]">
          {unpaid.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center gap-2 py-2.5">
              <span><strong>{i.ref}</strong> · {i.customerName || "Walk-in"} · {i.customerPhone}</span>
              <span className="text-[var(--dim)]">{paymentStatusLabel[i.paymentStatus]}</span>
              <strong className="ml-auto text-[var(--rose-ink)]">ඉතිරිය {rs(i.grandTotalCents - i.paidCents)}</strong>
              <button type="button" className={ghostCls} onClick={() => onView(i.id)}>ගෙවීම දාන්න</button>
            </li>
          ))}
        </ul>
      </section>
      <section className={cardCls}>
        <h4 className="font-display text-xl font-bold">ගෙවීම් ඉතිහාසය ({allPayments.length})</h4>
        {allPayments.length === 0 && <p className="mt-2 text-[var(--dim)]">තවම ගෙවීම් නැහැ.</p>}
        <ul className="mt-2 divide-y divide-[var(--border)]">
          {allPayments.slice(0, 100).map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-2 py-2.5">
              <span>{p.kind === "refund" ? "↩️" : "💵"} <strong>{p.ref}</strong> · {p.invoice.ref} · {methodLabel(p.method)}
                <span className="block text-sm text-[var(--dim)]">{new Date(p.createdAt).toLocaleString("en-GB")}{p.note ? ` · ${p.note}` : ""}</span>
              </span>
              <strong className={`ml-auto ${p.kind === "refund" ? "text-[var(--rose-ink)]" : ""}`}>
                {p.kind === "refund" ? "− " : ""}{rs(p.amountCents)}
              </strong>
              <button type="button" className={ghostCls} onClick={() => onView(p.invoice.id)}>බිල</button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function CustomersView({ customers, invoices, onView, onNewBill }: {
  customers: BillCustomer[]; invoices: Invoice[];
  onView: (id: number) => void; onNewBill: (c: BillCustomer) => void;
}) {
  const qc = useQueryClient();
  const blank = { id: null as number | null, name: "", phone: "", whatsapp: "", address: "", customerType: "retail" as CustomerType };
  const [f, setF] = useState(blank);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const save = useMutation({
    mutationFn: () => api.saveCustomer(f),
    onSuccess: () => { setF(blank); setError(""); qc.invalidateQueries({ queryKey: ["billing"] }); },
    onError: (e) => setError(e instanceof Error ? e.message : "සුරකින්න බැරි වුණා."),
  });
  const del = useMutation({
    mutationFn: (id: number) => api.deleteCustomer({ id }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["billing"] }),
  });
  const stats = (c: BillCustomer) => {
    const rows = invoices.filter((i) => i.kind === "invoice" && i.status === "finalized"
      && (i.customerId === c.id || (c.phone && i.customerPhone.replace(/\D/g, "") === c.phone.replace(/\D/g, ""))));
    return {
      rows,
      total: rows.reduce((s, i) => s + i.grandTotalCents, 0),
      balance: rows.reduce((s, i) => s + Math.max(0, i.grandTotalCents - i.paidCents), 0),
    };
  };
  const shown = customers.filter((c) =>
    !search || `${c.name} ${c.phone}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="grid gap-5">
      <h3 className="font-display text-2xl font-bold">👥 Customer Accounts ({customers.length})</h3>
      <section className={cardCls}>
        <h4 className="font-display text-lg font-bold">{f.id ? "පාරිභෝගිකයා සංස්කරණය" : "➕ අලුත් පාරිභෝගිකයෙක්"}</h4>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="නම *"><input {...FIELDS.saveCustomer.name} aria-label="පාරිභෝගික නම" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={inputCls} /></Field>
          <Field label="වර්ගය">
            <select aria-label="පාරිභෝගික වර්ගය" value={f.customerType}
              onChange={(e) => setF({ ...f, customerType: e.target.value as CustomerType })} className={inputCls}>
              {CUSTOMER_TYPES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </Field>
          <Field label="දුරකථනය"><input {...FIELDS.saveCustomer.phone} aria-label="දුරකථනය" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className={inputCls} placeholder="071 413 8877" /></Field>
          <Field label="WhatsApp"><input {...FIELDS.saveCustomer.whatsapp} aria-label="WhatsApp" inputMode="tel" value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} className={inputCls} placeholder="+94 71 946 2424" /></Field>
          <div className="sm:col-span-2">
            <Field label="ලිපිනය"><input {...FIELDS.saveCustomer.address} aria-label="ලිපිනය" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} className={inputCls} /></Field>
          </div>
        </div>
        {error && <p role="alert" className="mt-2 font-semibold text-[var(--rose-ink)]">{error}</p>}
        <div className="mt-3 flex gap-2">
          <button type="button" disabled={save.isPending || !f.name.trim()} onClick={() => save.mutate()} className={btnCls}>💾 සුරකින්න</button>
          {f.id && <button type="button" className={ghostCls} onClick={() => setF(blank)}>අලුත් එකක්</button>}
        </div>
      </section>
      <input aria-label="පාරිභෝගිකයන් හොයන්න" placeholder="🔍 නමෙන් හෝ අංකයෙන් හොයන්න…" value={search}
        onChange={(e) => setSearch(e.target.value)} className={inputCls} />
      {shown.length === 0 && <p className="text-[var(--dim)]">පාරිභෝගිකයන් නැහැ. බිලක් හදද්දීත් සුරකින්න පුළුවන්.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {shown.map((c) => {
          const st = stats(c);
          return (
            <article key={c.id} className="rounded-2xl bg-[var(--surface)] p-4 shadow ring-1 ring-[var(--border)]">
              <p className="font-display text-lg font-bold">{c.name}</p>
              <p className="text-sm text-[var(--dim)]">{custTypeLabel(c.customerType)} · 📞 {c.phone || "—"}{c.whatsapp && c.whatsapp !== c.phone ? ` · WhatsApp ${c.whatsapp}` : ""}</p>
              {c.address && <p className="text-sm text-[var(--dim)]">📍 {c.address}</p>}
              <p className="mt-2">
                බිල් {st.rows.length}ක් · මිලදී ගැනීම් <strong>{rs(st.total)}</strong>
                {st.balance > 0 && <span className="font-semibold text-[var(--rose-ink)]"> · ඉතිරිය {rs(st.balance)}</span>}
              </p>
              {st.rows.length > 0 && (
                <ul className="mt-2 grid gap-1 text-sm">
                  {st.rows.slice(0, 5).map((i) => (
                    <li key={i.id}>
                      <button type="button" className="font-medium text-[var(--botanical)] dark:text-[var(--gold-soft)] underline underline-offset-2"
                        onClick={() => onView(i.id)}>{i.ref}</button>
                      {" "}· {new Date(i.finalizedAt ?? i.createdAt).toLocaleDateString("en-GB")} · {rs(i.grandTotalCents)} · {paymentStatusLabel[i.paymentStatus]}
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className={btnCls} onClick={() => onNewBill(c)}>🧾 අලුත් බිලක්</button>
                <button type="button" className={ghostCls}
                  onClick={() => setF({ id: c.id, name: c.name, phone: c.phone, whatsapp: c.whatsapp, address: c.address, customerType: c.customerType as CustomerType })}>
                  ✏️ සංස්කරණය
                </button>
                <button type="button" className="rounded-full px-4 py-2 font-semibold text-[var(--rose-ink)] ring-1 ring-[var(--rose)]"
                  onClick={() => del.mutate(c.id)}>🗑</button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function ReturnsView({ invoices, onView }: { invoices: Invoice[]; onView: (id: number) => void }) {
  const rows = invoices.flatMap((i) => i.returns.map((r) => ({ ...r, invoice: i })))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div className="grid gap-4">
      <h3 className="font-display text-2xl font-bold">↩️ Sales Returns ({rows.length})</h3>
      <p className="text-[var(--dim)]">Return එකක් දාන්න බිල ඇරලා එතනින් දාන්න. මල් විකුණන්න පුළුවන් නම් විතරක් තොගයට ආපසු දාන්න කියලා තෝරන්න.</p>
      {rows.length === 0 && <p className="text-[var(--dim)]">තවම returns නැහැ.</p>}
      <div className="grid gap-3">
        {rows.map((r) => (
          <article key={r.id} className="rounded-2xl bg-[var(--surface)] p-4 shadow ring-1 ring-[var(--border)]">
            <div className="flex flex-wrap items-center gap-2">
              <strong>{r.itemName}</strong> × {qtyFmt(r.qtyMilli)}
              <span className="text-[var(--dim)]">{r.invoice.ref} · {new Date(r.createdAt).toLocaleString("en-GB")}</span>
              <strong className="ml-auto">{rs(r.amountCents)}</strong>
            </div>
            <p className="mt-1 text-sm text-[var(--dim)]">
              හේතුව: {r.reason} · {r.restocked ? "✅ තොගයට දැම්මා" : "තොගයට දැම්මේ නැහැ"} · {r.createdBy}
            </p>
            <button type="button" className={`${ghostCls} mt-2`} onClick={() => onView(r.invoice.id)}>බිල බලන්න</button>
          </article>
        ))}
      </div>
    </div>
  );
}

function ReportsView({ invoices }: { invoices: Invoice[] }) {
  const [preset, setPreset] = useState<"today" | "week" | "month" | "custom">("today");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [custType, setCustType] = useState("all");
  const [notice, setNotice] = useState("");

  const range = useMemo(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (preset === "today") return { from: start, to: new Date(start.getTime() + 86400000) };
    if (preset === "week") return { from: new Date(start.getTime() - 6 * 86400000), to: new Date(start.getTime() + 86400000) };
    if (preset === "month") return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: new Date(now.getFullYear(), now.getMonth() + 1, 1) };
    return {
      from: from ? new Date(`${from}T00:00:00`) : new Date(0),
      to: to ? new Date(new Date(`${to}T00:00:00`).getTime() + 86400000) : new Date(8640000000000000),
    };
  }, [preset, from, to]);

  const rows = invoices.filter((i) => {
    if (i.kind !== "invoice" || i.status !== "finalized") return false;
    const d = new Date(i.finalizedAt ?? i.createdAt);
    if (d < range.from || d >= range.to) return false;
    if (custType !== "all" && i.customerType !== custType) return false;
    return true;
  });
  const sum = (fn: (i: Invoice) => number) => rows.reduce((s, i) => s + fn(i), 0);
  const paymentsInRange = invoices.flatMap((i) => i.payments)
    .filter((p) => { const d = new Date(p.createdAt); return d >= range.from && d < range.to; });
  const payBy = (m: string) => paymentsInRange.filter((p) => p.method === m)
    .reduce((s, p) => s + (p.kind === "refund" ? -p.amountCents : p.amountCents), 0);
  const customAdj = rows.reduce((s, i) => s + i.items
    .filter((it) => it.isCustomPrice)
    .reduce((a, it) => a + Math.round((it.originalUnitPriceCents - it.finalUnitPriceCents) * it.qtyMilli / 1000), 0), 0);
  const returnsInRange = invoices.flatMap((i) => i.returns)
    .filter((r) => { const d = new Date(r.createdAt); return d >= range.from && d < range.to; });
  const unpaidRows = rows.filter((i) => i.grandTotalCents - i.paidCents > 0);

  const stats: [string, string][] = [
    ["විකුණුම් එකතුව (Sales)", rs(sum((i) => i.grandTotalCents))],
    ["බිල් ගණන (Invoices)", String(rows.length)],
    ["සිල්ලර (Retail/Walk-in/Website)", rs(sum((i) => ["retail", "walkin", "website"].includes(i.customerType) ? i.grandTotalCents : 0))],
    ["තොග (Wholesale/Business)", rs(sum((i) => ["wholesale", "business"].includes(i.customerType) ? i.grandTotalCents : 0))],
    ["වට්ටම් එකතුව (Discounts)", rs(sum((i) => i.lineDiscountCents + i.invoiceDiscountCents))],
    ["Custom price වෙනස්කම්", rs(customAdj)],
    ["අමතර ගාස්තු", rs(sum((i) => i.deliveryCents + i.packagingCents + i.otherChargesCents))],
    ["Cash ගෙවීම්", rs(payBy("cash"))],
    ["Bank ගෙවීම්", rs(payBy("bank"))],
    ["Card ගෙවීම්", rs(payBy("card"))],
    ["වෙනත් ගෙවීම්", rs(payBy("other"))],
    ["නොගෙවූ බිල්", `${unpaidRows.length}ක් · ${rs(unpaidRows.reduce((s, i) => s + i.grandTotalCents - i.paidCents, 0))}`],
    ["Returns", `${returnsInRange.length}ක් · ${rs(returnsInRange.reduce((s, r) => s + r.amountCents, 0))}`],
  ];

  const exportCsv = () => {
    const head = "Invoice,Date,Customer,Phone,Type,Subtotal,Discounts,Charges,Grand Total,Paid,Balance,Payment Status";
    const lines = rows.map((i) => [
      i.ref, new Date(i.finalizedAt ?? i.createdAt).toISOString().slice(0, 10),
      `"${i.customerName.replace(/"/g, '""')}"`, i.customerPhone, i.customerType,
      (i.subtotalCents / 100).toFixed(2),
      ((i.lineDiscountCents + i.invoiceDiscountCents) / 100).toFixed(2),
      ((i.deliveryCents + i.packagingCents + i.otherChargesCents) / 100).toFixed(2),
      (i.grandTotalCents / 100).toFixed(2), (i.paidCents / 100).toFixed(2),
      ((i.grandTotalCents - i.paidCents) / 100).toFixed(2), i.paymentStatus,
    ].join(","));
    downloadBlob(new Blob([[head, ...lines].join("\n")], { type: "text/csv" }),
      `sar-sales-report-${new Date().toISOString().slice(0, 10)}.csv`);
    setNotice("CSV එක download වුණා.");
  };
  const exportPdf = async () => {
    await downloadReportPdf(
      `Sales Report — ${preset === "today" ? "Today" : preset === "week" ? "Last 7 days" : preset === "month" ? "This month" : "Custom"}`,
      stats.map(([k, v]) => `${k}: ${v}`),
      `sar-sales-report-${new Date().toISOString().slice(0, 10)}.pdf`);
    setNotice("PDF report එක download වුණා.");
  };

  return (
    <div className="grid gap-5">
      <h3 className="font-display text-2xl font-bold">📊 Daily Sales Report</h3>
      <div className="flex flex-wrap gap-2" role="group" aria-label="කාලය">
        {([["today", "අද"], ["week", "සතිය (දවස් 7)"], ["month", "මේ මාසය"], ["custom", "දිනය තෝරන්න"]] as const).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={preset === id} onClick={() => setPreset(id)}
            className={`rounded-full px-4 py-2 font-semibold ${preset === id ? "bg-[var(--green)] text-[#F7F5EF]" : "bg-[var(--surface)] ring-1 ring-[var(--border)]"}`}>
            {label}
          </button>
        ))}
        <select aria-label="පාරිභෝගික වර්ගය" value={custType} onChange={(e) => setCustType(e.target.value)}
          className="h-11 rounded-full bg-[var(--surface)] px-3 ring-1 ring-[var(--border)]">
          <option value="all">වර්ගය: ඔක්කොම</option>
          {CUSTOMER_TYPES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </div>
      {preset === "custom" && (
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="සිට"><input aria-label="සිට දිනය" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputCls} /></Field>
          <Field label="දක්වා"><input aria-label="දක්වා දිනය" type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inputCls} /></Field>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-[var(--surface)] p-4 shadow ring-1 ring-[var(--border)]">
            <p className="font-semibold text-[var(--dim)]">{k}</p>
            <p className="font-display text-2xl font-extrabold">{v}</p>
          </div>
        ))}
      </div>
      <p className="text-sm text-[var(--dim)]">මේ අගයන් අවසන් කළ (finalized) බිල්වලින් විතරයි. හදපු අගයන් නැහැ.</p>
      {notice && <p role="status" className="font-medium text-[var(--botanical)] dark:text-[var(--gold-soft)]">{notice}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnCls} onClick={exportCsv}>📥 CSV බාගන්න</button>
        <button type="button" className={ghostCls} onClick={() => { void exportPdf(); }}>📄 PDF Report බාගන්න</button>
      </div>
    </div>
  );
}

function BillingSettings({ settings }: { settings: Record<string, string> }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ ...settings });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const save = useMutation({
    mutationFn: () => api.saveBillingSettings({ values: f }),
    onSuccess: () => {
      setSaved(true); setError("");
      qc.invalidateQueries({ queryKey: ["billing"] });
      setTimeout(() => setSaved(false), 2000);
    },
    onError: () => setError("සුරකින්න බැරි වුණා."),
  });
  const field = (key: string, label: string, placeholder = "") => (
    <Field label={label}>
      <input aria-label={label} value={f[key] ?? ""} placeholder={placeholder}
        onChange={(e) => setF({ ...f, [key]: e.target.value })} className={inputCls} />
    </Field>
  );
  return (
    <div className={cardCls}>
      <h3 className="font-display text-2xl font-bold">⚙️ Invoice Settings</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {field("billingBusinessName", "ව්‍යාපාරයේ නම")}
        {field("billingTagline", "Tagline")}
        {field("billingAddress", "ලිපිනය")}
        {field("billingPhone1", "දුරකථනය 1")}
        {field("billingPhone2", "දුරකථනය 2")}
        {field("billingWhatsapp", "WhatsApp අංකය")}
        {field("billingPrefix", "Invoice prefix (උදා: SAR-INV)")}
        {field("billingQuotationPrefix", "Quotation prefix (උදා: SAR-QUO)")}
        {field("billingCurrency", "මුදල් ඒකකය")}
        {field("billingFooter", "බිලේ යට පණිවිඩය")}
        {field("billingNote", "අමතර සටහන (අවශ්‍ය නම්)")}
        <Field label="සාමාන්‍ය ගෙවීමේ ක්‍රමය">
          <select aria-label="සාමාන්‍ය ගෙවීමේ ක්‍රමය" value={f.billingDefaultPayment ?? "cash"}
            onChange={(e) => setF({ ...f, billingDefaultPayment: e.target.value })} className={inputCls}>
            <option value="cash">💵 Cash</option>
            <option value="bank">🏦 Bank Transfer</option>
            <option value="card">💳 Card</option>
            <option value="other">🔖 Other</option>
          </select>
        </Field>
        <Field label="Thermal printer පළල">
          <select aria-label="Thermal printer පළල" value={f.billingThermalWidth ?? "80"}
            onChange={(e) => setF({ ...f, billingThermalWidth: e.target.value })} className={inputCls}>
            <option value="80">80mm</option>
            <option value="58">58mm</option>
          </select>
        </Field>
        <Field label="බිලේ භාෂාව">
          <select aria-label="බිලේ භාෂාව" value={f.billingLanguage ?? "si"}
            onChange={(e) => setF({ ...f, billingLanguage: e.target.value })} className={inputCls}>
            <option value="si">සිංහල</option>
            <option value="en">English</option>
            <option value="ta">தமிழ்</option>
          </select>
        </Field>
        {field("billingTaxName", "බදු නම (තියෙනවා නම් විතරක්)")}
        {field("billingTaxPercent", "බදු ප්‍රතිශතය % (හිස් නම් බදු නැහැ)")}
      </div>
      <p className="mt-3 text-sm text-[var(--dim)]">
        බදු ප්‍රතිශතය හිස්ව තිබ්බොත් බිල්වලට බදු එකතු වෙන්නේ නැහැ. Invoice අංකය: {(f.billingPrefix || "SAR-INV")}-{new Date().getFullYear()}-0001 වගේ හැදෙනවා.
        WhatsApp එකෙන් PDF එක කෙලින්ම යවන්න නම් WhatsApp Business API එක ඕනේ; නැත්නම් PDF එක download වෙලා WhatsApp එක ඇරෙනවා, PDF එක අතින් attach කරන්න ඕනේ.
      </p>
      {error && <p role="alert" className="mt-2 font-semibold text-[var(--rose-ink)]">{error}</p>}
      <button type="button" disabled={save.isPending} onClick={() => save.mutate()} className={`${btnCls} mt-5 px-8 py-3 text-lg`}>
        {saved ? "සුරැකුණා ✓" : "💾 සුරකින්න"}
      </button>
    </div>
  );
}
