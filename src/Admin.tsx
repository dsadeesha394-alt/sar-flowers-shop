import { useEffect, useState, type ChangeEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fileToBase64 } from "./api";
import { api, clearAdminToken, getAdminToken, setAdminToken, type ApiResponse } from "./api";
import { T, type Lang } from "./i18n";
import { BotanicalSprig, fmtLkr, imgOf, Wordmark, type Bouquet, type Product, type Variant } from "./App";
import { actionFields } from "./fields";
import { Billing } from "./Billing";
import type { Actions } from "../server/src/actions";

const FIELDS = actionFields<typeof Actions>();

type AdminData = ApiResponse<typeof api, "adminData">;
type Order = AdminData["orders"][number];

const inputCls = "h-11 w-full rounded-xl bg-[var(--bg)] px-3 ring-1 ring-[var(--border)] outline-none focus:ring-2 focus:ring-[var(--gold)]";
const labelCls = "mb-1 block text-sm font-semibold text-[var(--dim)]";
const btnCls = "rounded-full bg-[var(--green)] px-5 py-2.5 font-semibold text-[#F7F5EF] disabled:opacity-50";
const ghostCls = "rounded-full px-4 py-2 font-medium ring-1 ring-[var(--border)]";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className={labelCls}>{label}</span>{children}</label>;
}

function StockSelect({ value, onChange, label }: {
  value: "unknown" | "in" | "limited" | "out";
  onChange: (v: "unknown" | "in" | "limited" | "out") => void;
  label: string;
}) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as "unknown" | "in" | "limited" | "out")} className={inputCls}>
      <option value="unknown">තොගය යාවත්කාලීන කරලා නැහැ</option>
      <option value="in">● නැවුම් මල් තොග තිබේ</option>
      <option value="limited">● සීමිත තොගයක් ඇත</option>
      <option value="out">● තොග අවසන්</option>
    </select>
  );
}

/* Admin password lock (owner request 2026-12-29). The password is set by
   the owner on first entry and checked on the server; the dashboard only
   opens with a valid unlock token, and every admin action re-checks that
   token server-side. */
export function Admin({ lang, setLang, onBack }: {
  lang: Lang; setLang: (l: Lang) => void; onBack: () => void;
}) {
  const [state, setState] = useState<"checking" | "setup" | "locked" | "unlocked">("checking");

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const s = await api.validateAdminSession({});
        if (!live) return;
        setState(!s.configured ? "setup" : s.valid ? "unlocked" : "locked");
      } catch {
        if (live) setState(getAdminToken() ? "unlocked" : "locked");
      }
    })();
    return () => { live = false; };
  }, []);

  const lockNow = async () => {
    try { await api.lockAdmin({}); } catch { /* already locked server-side */ }
    clearAdminToken();
    setState("locked");
  };

  if (state === "checking") {
    return <p className="py-20 text-center text-lg">🔒 පරීක්ෂා කරමින්…</p>;
  }
  if (state !== "unlocked") {
    return <AdminLockScreen mode={state} onBack={onBack} onUnlocked={() => setState("unlocked")} />;
  }
  return <AdminDashboard lang={lang} setLang={setLang} onBack={onBack} onLock={lockNow} />;
}

function AdminLockScreen({ mode, onBack, onUnlocked }: {
  mode: "setup" | "locked"; onBack: () => void; onUnlocked: () => void;
}) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");

  const submit = useMutation({
    mutationFn: async () => (mode === "setup"
      ? await api.setAdminPassword({ password })
      : await api.unlockAdmin({ password })),
    onSuccess: (r) => { setAdminToken(r.token); onUnlocked(); },
    onError: (e) => setError(e instanceof Error ? e.message : "වැරදුණා. ආයෙත් උත්සාහ කරන්න."),
  });

  const go = () => {
    setError("");
    if (mode === "setup") {
      if (password.length < 6) { setError("Password එකට අකුරු/අංක 6ක්වත් දාන්න."); return; }
      if (password !== confirm) { setError("Password දෙක එක වගේ නැහැ. ආයෙත් බලලා දාන්න."); return; }
    } else if (!password) {
      setError("Password එක දාන්න.");
      return;
    }
    submit.mutate();
  };

  return (
    <div className="mx-auto max-w-md px-4 pb-16 pt-10">
      <div className="rounded-[2rem] bg-[var(--surface)] p-6 shadow-[0_24px_56px_rgba(36,70,56,0.18)] ring-1 ring-[var(--border)] sm:p-8">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[var(--sage-tint)] text-4xl" aria-hidden="true">🔒</div>
        <h1 className="font-display mt-4 text-center text-3xl leading-snug">
          {mode === "setup" ? "Admin password එකක් දාන්න" : "පරිපාලක අගුළු දාලා"}
        </h1>
        <p className="font-desc mt-2 text-center text-[var(--dim)]">
          {mode === "setup"
            ? "මුලින්ම ඔබ කැමති password එකක් දාන්න. ඊළඟ වතාවේ ඉඳන් admin එකට එන්න ඒ password එක ඕනේ. අකුරු/අංක 6ක්වත් දාන්න, අමතක නොවෙන එකක්."
            : "Admin එකට ඇතුළු වෙන්න password එක දාන්න."}
        </p>
        <form className="mt-5 space-y-4" onSubmit={(e) => { e.preventDefault(); go(); }}>
          <Field label={mode === "setup" ? "අලුත් password එක" : "Password එක"}>
            <div className="flex gap-2">
              {mode === "setup" ? (
                <input
                  {...FIELDS.setAdminPassword.password}
                  aria-label="අලුත් password එක"
                  type={show ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputCls} h-12 text-lg`}
                />
              ) : (
                <input
                  {...FIELDS.unlockAdmin.password}
                  aria-label="Password එක"
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputCls} h-12 text-lg`}
                />
              )}
              <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show}
                aria-label={show ? "Password එක හංගන්න" : "Password එක පෙන්වන්න"}
                className={`${ghostCls} shrink-0 px-3 text-xl`}>
                {show ? "🙈" : "👁️"}
              </button>
            </div>
          </Field>
          {mode === "setup" && (
            <Field label="Password එක ආයෙත් දාන්න">
              <input
                aria-label="Password එක ආයෙත් දාන්න"
                type={show ? "text" : "password"}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className={`${inputCls} h-12 text-lg`}
              />
            </Field>
          )}
          {error && (
            <p role="alert" className="rounded-2xl bg-[var(--rose-tint)] px-4 py-3 font-semibold text-[var(--rose-ink)]">{error}</p>
          )}
          <button type="submit" disabled={submit.isPending} className={`${btnCls} w-full py-3.5 text-lg`}>
            {submit.isPending ? "පරීක්ෂා කරමින්…" : mode === "setup" ? "🔐 Password එක දාලා ඇතුළු වෙන්න" : "🔓 ඇතුළු වෙන්න"}
          </button>
        </form>
        <button type="button" onClick={onBack} className={`${ghostCls} mt-4 w-full py-2.5`}>
          ← සාප්පුවට ආපහු යන්න
        </button>
      </div>
    </div>
  );
}

function AdminDashboard({ lang, setLang, onBack, onLock }: {
  lang: Lang; setLang: (l: Lang) => void; onBack: () => void; onLock: () => void;
}) {
  const t = T[lang];
  const [tab, setTab] = useState<"billing" | "flowers" | "quality" | "stock" | "bouquets" | "orders" | "customers" | "promos" | "settings" | "gallery">("billing");
  const q = useQuery({ queryKey: ["admin"], queryFn: () => api.adminData({}) });
  const data = q.data;
  // Session expired or locked elsewhere: back to the password screen.
  useEffect(() => {
    if (q.isError && q.error instanceof Error && q.error.message.includes("Admin is locked")) onLock();
  }, [q.isError, q.error, onLock]);
  const newOrders = data?.orders.filter((o) => o.status === "new").length ?? 0;

  const tabs = [
    { id: "billing" as const, icon: "🧾", label: "BILLING & POS", badge: 0 },
    { id: "flowers" as const, icon: "🌸", label: `මල් (${data?.products.length ?? 0})`, badge: data?.products.length ?? 0 },
    { id: "quality" as const, icon: "⭐", label: "ගුණාත්මකභාවය සහ මිල", badge: 0 },
    { id: "stock" as const, icon: "📦", label: "තොග", badge: 0 },
    { id: "bouquets" as const, icon: "💐", label: `කළඹ (${data?.bouquets.length ?? 0})`, badge: data?.bouquets.length ?? 0 },
    { id: "orders" as const, icon: "🛒", label: `ඇණවුම්${newOrders ? ` (${newOrders} අලුත්)` : ""}`, badge: newOrders },
    { id: "customers" as const, icon: "👥", label: `පාරිභෝගිකයන් (${data?.customers.length ?? 0})`, badge: data?.customers.length ?? 0 },
    { id: "promos" as const, icon: "🎉", label: "දීමනා", badge: 0 },
    { id: "gallery" as const, icon: "🖼️", label: "ඡායාරූප", badge: 0 },
    { id: "settings" as const, icon: "⚙️", label: "සැකසුම්", badge: 0 },
  ];
  const activeTab = tabs.find((tb) => tb.id === tab) ?? tabs[0];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16">
      <header className="relative mt-4 flex flex-wrap items-center gap-4 overflow-hidden rounded-[2rem] bg-[var(--botanical)] px-5 py-5 text-[#F7F5EF] shadow-[0_24px_56px_rgba(36,70,56,0.24)] sm:px-7">
        <BotanicalSprig className="pointer-events-none absolute -right-3 top-0 h-36 w-24 text-[var(--sage)] opacity-50" />
        <button type="button" onClick={onBack} className="relative rounded-full px-4 py-2 font-medium ring-1 ring-white/35 transition hover:bg-white/10">← {t.backToShop}</button>
        <Wordmark size="sm" />
        <h1 className="font-display relative text-3xl leading-snug text-[#F7F5EF]">
          {t.admin}
        </h1>
        <button type="button" onClick={onLock} aria-label="Admin එක අගුළු දාන්න (Lock admin)" title="Admin එක අගුළු දාන්න"
          className="relative ml-auto flex items-center gap-1.5 rounded-full px-3.5 py-2 font-semibold ring-1 ring-white/35 transition hover:bg-white/10">
          <span aria-hidden="true">🔒</span>
          <span className="hidden sm:inline">අගුළු දාන්න</span>
        </button>
        <div className="flex gap-1" role="group" aria-label="Language">
          {(["si", "en", "ta"] as Lang[]).map((l) => (
            <button key={l} type="button" onClick={() => setLang(l)} aria-pressed={lang === l}
              className={`rounded-full px-2.5 py-1 text-sm font-semibold ${lang === l ? "bg-[var(--champagne)] text-[#131914]" : "text-[#F7F5EF] ring-1 ring-white/35"}`}>
              {l === "si" ? "සිං" : l === "en" ? "EN" : "தமிழ்"}
            </button>
          ))}
        </div>
      </header>

      {/* Phone: icon-only buttons that wrap, so every section fits without
          sideways scrolling or cut-off labels (owner request 2026-12-29).
          Wider screens keep the full labelled pills. */}
      <nav className="no-scrollbar mt-5 flex flex-wrap gap-2 pb-1 sm:-mx-4 sm:flex-nowrap sm:overflow-x-auto sm:px-4 sm:pb-2" aria-label="Admin">
        {tabs.map((tb) => (
          <button key={tb.id} type="button" onClick={() => setTab(tb.id)} aria-pressed={tab === tb.id}
            aria-label={tb.label} title={tb.label}
            className={`relative flex h-12 w-12 shrink-0 items-center justify-center whitespace-nowrap rounded-2xl text-[22px] font-semibold transition sm:h-auto sm:w-auto sm:rounded-full sm:px-4 sm:py-2.5 sm:text-base ${tab === tb.id ? "bg-[var(--botanical)] text-[#F7F5EF] shadow-[0_12px_28px_rgba(36,70,56,0.24)] ring-2 ring-[var(--champagne)] sm:ring-0" : "bg-white ring-1 ring-[var(--border)] hover:bg-[var(--sage-tint)] dark:bg-[var(--surface)]"}`}>
            <span aria-hidden="true">{tb.icon}</span>
            <span className="ml-1.5 hidden sm:inline">{tb.label}</span>
            {tb.badge > 0 && (
              <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-[var(--rose)] px-1 py-0.5 text-center text-[11px] font-bold leading-none text-white sm:hidden">{tb.badge}</span>
            )}
          </button>
        ))}
      </nav>
      <p className="mt-2 text-lg font-extrabold sm:hidden" aria-live="polite">
        <span aria-hidden="true">{activeTab?.icon}</span> {activeTab?.label}
      </p>

      {q.isPending && <p className="py-16 text-center text-lg">{t.loading}</p>}
      {q.isError && (
        <div className="py-16 text-center">
          <p>{t.loadFail}</p>
          <button type="button" onClick={() => q.refetch()} className={`${btnCls} mt-4`}>{t.retry}</button>
        </div>
      )}

      {data && tab === "billing" && <Billing products={data.products} bouquets={data.bouquets} grades={data.grades} batches={data.batches} />}
      {data && tab === "flowers" && <FlowersTab products={data.products} />}
      {data && tab === "quality" && <QualityTab data={data} />}
      {data && tab === "stock" && <StockTab data={data} />}
      {data && tab === "bouquets" && <BouquetsTab bouquets={data.bouquets} />}
      {data && tab === "orders" && <OrdersTab orders={data.orders} />}
      {data && tab === "customers" && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.customers.length === 0 && <p className="text-[var(--dim)]">තවම පාරිභෝගිකයන් නැහැ.</p>}
          {data.customers.map((c) => (
            <div key={c.phone} className="rounded-2xl bg-[var(--surface)] p-4 shadow ring-1 ring-[var(--border)]">
              <p className="font-display text-lg font-bold">{c.name}</p>
              <p className="text-[var(--dim)]">📞 {c.phone}</p>
              <p className="mt-1 text-sm">ඇණවුම්: {c.orders} · අන්තිම: {new Date(c.lastAt).toLocaleDateString("en-GB")}</p>
              <a className="mt-2 inline-block font-semibold text-[var(--botanical)] dark:text-[var(--gold-soft)] underline underline-offset-4"
                href={`https://wa.me/94${c.phone.replace(/\D/g, "").replace(/^0/, "")}`} target="_blank" rel="noreferrer">
                💬 WhatsApp
              </a>
            </div>
          ))}
        </div>
      )}
      {data && tab === "promos" && <PromosTab promos={data.promotions} />}
      {data && tab === "gallery" && <GalleryTab gallery={data.gallery} />}
      {data && tab === "settings" && <SettingsTab settings={data.settings} />}
    </div>
  );
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["admin"] });
    qc.invalidateQueries({ queryKey: ["shop"] });
  };
}

function FlowersTab({ products }: { products: Product[] }) {
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  if (editing) {
    return <ProductEditor product={editing === "new" ? null : editing} onDone={() => setEditing(null)} />;
  }
  return (
    <div className="mt-4">
      <button type="button" onClick={() => setEditing("new")} className={`${btnCls} text-lg`}>
        ➕ අලුත් මලක් එකතු කරන්න
      </button>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => {
          const img = imgOf(p.imageUrl, p.imageKey);
          return (
            <button key={p.id} type="button" onClick={() => setEditing(p)}
              className="flex items-center gap-3 rounded-2xl bg-[var(--surface)] p-3 text-left shadow ring-1 ring-[var(--border)] transition hover:ring-[var(--gold)]">
              {img
                ? <img src={img} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
                : <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[var(--sage)] text-2xl" aria-hidden>✿</span>}
              <span className="min-w-0">
                <span className="font-display block truncate text-lg font-bold">{p.nameSi}</span>
                <span className="block text-sm text-[var(--dim)]">
                  {p.priceLkr != null ? fmtLkr(p.priceLkr) : "මිල දාලා නැහැ"} ·{" "}
                  {p.stockStatus === "in" ? "● තොග තිබේ" : p.stockStatus === "limited" ? "● සීමිතයි" : p.stockStatus === "out" ? "● තොග නැත" : "තොගය දාලා නැහැ"}
                </span>
                <span className="block text-sm text-[var(--dim)]">
                  පාට වර්ග {p.variants.length}{p.featured ? " · ⭐ ප්‍රධාන" : ""}{!p.active ? " · 🙈 හංගලා" : ""}
                </span>
              </span>
              <span aria-hidden className="ml-auto text-xl">✏️</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ProductEditor({ product, onDone }: { product: Product | null; onDone: () => void }) {
  const invalidate = useInvalidate();
  const [f, setF] = useState({
    nameSi: product?.nameSi ?? "", nameEn: product?.nameEn ?? "", nameTa: product?.nameTa ?? "",
    captionSi: product?.captionSi ?? "", captionEn: product?.captionEn ?? "", captionTa: product?.captionTa ?? "",
    descSi: product?.descSi ?? "", descEn: product?.descEn ?? "", descTa: product?.descTa ?? "",
    unitSi: product?.unitSi ?? "මලක්", unitEn: product?.unitEn ?? "per flower", unitTa: product?.unitTa ?? "ஒரு பூ",
    price: product?.priceLkr != null ? String(product.priceLkr) : "",
    grade: product?.grade ?? "", stemLength: product?.stemLength ?? "",
    wholesalePrice: product?.wholesalePriceLkr != null ? String(product.wholesalePriceLkr) : "",
    wholesaleMinQty: product?.wholesaleMinQty != null ? String(product.wholesaleMinQty) : "",
    receivedDate: product?.receivedDate ?? "",
    stock: product?.stock != null ? String(product.stock) : "",
    stockStatus: product?.stockStatus ?? "unknown" as "unknown" | "in" | "limited" | "out",
    active: product?.active ?? true, featured: product?.featured ?? false,
    sortOrder: product?.sortOrder ?? 99,
  });
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const set = (k: keyof typeof f, v: string | boolean | number) => setF((cur) => ({ ...cur, [k]: v }));

  const save = useMutation({
    mutationFn: () => api.saveProduct({
      id: product?.id ?? null,
      nameSi: f.nameSi.trim(), nameEn: f.nameEn.trim(), nameTa: f.nameTa.trim(),
      captionSi: f.captionSi.trim(), captionEn: f.captionEn.trim(), captionTa: f.captionTa.trim(),
      descSi: f.descSi.trim(), descEn: f.descEn.trim(), descTa: f.descTa.trim(),
      unitSi: f.unitSi.trim(), unitEn: f.unitEn.trim(), unitTa: f.unitTa.trim(),
      priceLkr: f.price.trim() ? Number(f.price) : null,
      grade: f.grade.trim(), stemLength: f.stemLength.trim(),
      wholesalePriceLkr: f.wholesalePrice.trim() ? Number(f.wholesalePrice) : null,
      wholesaleMinQty: f.wholesaleMinQty.trim() ? Number(f.wholesaleMinQty) : null,
      receivedDate: f.receivedDate,
      stock: f.stock.trim() ? Number(f.stock) : null,
      stockStatus: f.stockStatus, active: f.active, featured: f.featured, sortOrder: f.sortOrder,
    }),
    onSuccess: () => { invalidate(); onDone(); },
    onError: () => setError("සුරකින්න බැරි වුණා. ආයෙත් උත්සාහ කරන්න."),
  });
  const del = useMutation({
    mutationFn: () => api.deleteProduct({ id: product?.id ?? 0 }),
    onSuccess: () => { invalidate(); onDone(); },
  });
  const photo = useMutation({
    mutationFn: async (file: File) => {
      const { dataBase64, mimeType } = await fileToBase64(file);
      return api.setProductPhoto({ id: product?.id ?? 0, dataBase64, mimeType });
    },
    onSuccess: invalidate,
    onError: () => setError("ඡායාරූපය දාන්න බැරි වුණා."),
  });

  const img = product ? imgOf(product.imageUrl, product.imageKey) : null;
  return (
    <div className="mt-4 rounded-3xl bg-[var(--surface)] p-5 shadow ring-1 ring-[var(--border)]">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onDone} className={ghostCls}>← ආපසු</button>
        <h2 className="font-display text-2xl font-extrabold">{product ? `${product.nameSi} සංස්කරණය` : "අලුත් මලක්"}</h2>
      </div>

      {product && (
        <div className="mt-4 flex items-center gap-4">
          {img
            ? <img src={img} alt="" className="h-24 w-24 rounded-2xl object-cover" />
            : <span className="flex h-24 w-24 items-center justify-center rounded-2xl bg-[var(--sage)] text-3xl" aria-hidden>✿</span>}
          <label className={`${ghostCls} cursor-pointer`}>
            📷 ඡායාරූපය වෙනස් කරන්න
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only"
              aria-label="මලේ ඡායාරූපය"
              onChange={(e: ChangeEvent<HTMLInputElement>) => {
                const file = e.target.files?.[0];
                if (file) photo.mutate(file);
              }} />
          </label>
          {photo.isPending && <span>දාමින්…</span>}
        </div>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <Field label="නම (සිංහල) *"><input {...FIELDS.saveProduct.nameSi} aria-label="නම සිංහල" value={f.nameSi} onChange={(e) => set("nameSi", e.target.value)} className={inputCls} /></Field>
        <Field label="Name (English)"><input {...FIELDS.saveProduct.nameEn} aria-label="Name English" value={f.nameEn} onChange={(e) => set("nameEn", e.target.value)} className={inputCls} /></Field>
        <Field label="பெயர் (தமிழ்)"><input {...FIELDS.saveProduct.nameTa} aria-label="பெயர் தமிழ்" value={f.nameTa} onChange={(e) => set("nameTa", e.target.value)} className={inputCls} /></Field>
        <Field label="කැප්ෂන් එක (සිංහල)"><input {...FIELDS.saveProduct.captionSi} aria-label="කැප්ෂන් සිංහල" value={f.captionSi} onChange={(e) => set("captionSi", e.target.value)} className={inputCls} /></Field>
        <Field label="Caption (English)"><input {...FIELDS.saveProduct.captionEn} aria-label="Caption English" value={f.captionEn} onChange={(e) => set("captionEn", e.target.value)} className={inputCls} /></Field>
        <Field label="தலைப்பு வாசகம் (தமிழ்)"><input {...FIELDS.saveProduct.captionTa} aria-label="Caption Tamil" value={f.captionTa} onChange={(e) => set("captionTa", e.target.value)} className={inputCls} /></Field>
        <Field label="විස්තරය (සිංහල)"><input {...FIELDS.saveProduct.descSi} aria-label="විස්තරය සිංහල" value={f.descSi} onChange={(e) => set("descSi", e.target.value)} className={inputCls} /></Field>
        <Field label="Description (English)"><input {...FIELDS.saveProduct.descEn} aria-label="Description English" value={f.descEn} onChange={(e) => set("descEn", e.target.value)} className={inputCls} /></Field>
        <Field label="விளக்கம் (தமிழ்)"><input {...FIELDS.saveProduct.descTa} aria-label="விளக்கம் தமிழ்" value={f.descTa} onChange={(e) => set("descTa", e.target.value)} className={inputCls} /></Field>
        <Field label="ඒකකය (සිංහල)"><input {...FIELDS.saveProduct.unitSi} aria-label="ඒකකය සිංහල" value={f.unitSi} onChange={(e) => set("unitSi", e.target.value)} className={inputCls} /></Field>
        <Field label="Unit (English)"><input {...FIELDS.saveProduct.unitEn} aria-label="Unit English" value={f.unitEn} onChange={(e) => set("unitEn", e.target.value)} className={inputCls} /></Field>
        <Field label="அலகு (தமிழ்)"><input {...FIELDS.saveProduct.unitTa} aria-label="அலகு தமிழ்" value={f.unitTa} onChange={(e) => set("unitTa", e.target.value)} className={inputCls} /></Field>
        <Field label="මිල රු. (හිස් නම් මිල දාලා නැහැ)">
          <input {...FIELDS.saveProduct.priceLkr} aria-label="මිල රුපියල්" inputMode="numeric" placeholder="උදා: 150" value={f.price}
            onChange={(e) => set("price", e.target.value.replace(/\D/g, ""))} className={inputCls} />
        </Field>
        <Field label="තොග ප්‍රමාණය (හිස් නම් දාලා නැහැ)">
          <input {...FIELDS.saveProduct.stock} aria-label="තොග ප්‍රමාණය" inputMode="numeric" placeholder="උදා: 200" value={f.stock}
            onChange={(e) => set("stock", e.target.value.replace(/\D/g, ""))} className={inputCls} />
        </Field>
        <Field label="තොග තත්ත්වය">
          <StockSelect label="තොග තත්ත්වය" value={f.stockStatus} onChange={(v) => set("stockStatus", v)} />
        </Field>
        <Field label="පිළිවෙළ අංකය">
          <input {...FIELDS.saveProduct.sortOrder} aria-label="පිළිවෙළ අංකය" inputMode="numeric" value={f.sortOrder}
            onChange={(e) => set("sortOrder", Number(e.target.value.replace(/\D/g, "")) || 0)} className={inputCls} />
        </Field>
        <label className="flex items-center gap-2 pt-6 font-medium">
          <input type="checkbox" checked={f.featured} onChange={(e) => set("featured", e.target.checked)} className="h-5 w-5 accent-[#16382A]" />
          ⭐ ප්‍රධාන මලක් (ඉස්සරහින් පෙන්වන්න)
        </label>
        <label className="flex items-center gap-2 pt-6 font-medium">
          <input type="checkbox" checked={f.active} onChange={(e) => set("active", e.target.checked)} className="h-5 w-5 accent-[#16382A]" />
          සාප්පුවේ පෙන්වන්න
        </label>
      </div>

      {error && <p role="alert" className="mt-3 font-medium text-[var(--rose-ink)]">{error}</p>}
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" disabled={save.isPending || !f.nameSi.trim()}
          onClick={() => save.mutate()} className={`${btnCls} px-8 py-3 text-lg`}>
          {save.isPending ? "සුරකිමින්…" : "💾 සුරකින්න"}
        </button>
        {product && !confirmDelete && (
          <button type="button" onClick={() => setConfirmDelete(true)}
            className="rounded-full px-5 py-3 font-semibold text-[var(--rose-ink)] ring-1 ring-[var(--rose)]">
            🗑 මල අයින් කරන්න
          </button>
        )}
        {product && confirmDelete && (
          <>
            <span className="self-center font-semibold text-[var(--rose-ink)]">ඇත්තටම අයින් කරන්නද?</span>
            <button type="button" disabled={del.isPending} onClick={() => del.mutate()}
              className="rounded-full bg-[var(--rose)] px-5 py-3 font-bold text-[#131914]">ඔව්, අයින් කරන්න</button>
            <button type="button" onClick={() => setConfirmDelete(false)} className={ghostCls}>නැහැ</button>
          </>
        )}
      </div>

      {product && <VariantsEditor product={product} />}
    </div>
  );
}

function VariantsEditor({ product }: { product: Product }) {
  const invalidate = useInvalidate();
  const [adding, setAdding] = useState(false);
  return (
    <div className="mt-8 border-t border-[var(--border)] pt-5">
      <div className="flex items-center gap-3">
        <h3 className="font-display text-xl font-bold">🎨 පාට වර්ග ({product.variants.length})</h3>
        <button type="button" onClick={() => setAdding((a) => !a)} className={ghostCls}>➕ පාටක් එකතු කරන්න</button>
      </div>
      {adding && <VariantRow product={product} variant={null} onDone={() => { setAdding(false); invalidate(); }} />}
      <div className="mt-3 grid gap-3">
        {product.variants.map((v) => (
          <VariantRow key={v.id} product={product} variant={v} onDone={invalidate} />
        ))}
      </div>
    </div>
  );
}

function VariantRow({ product, variant, onDone }: {
  product: Product; variant: Variant | null; onDone: () => void;
}) {
  const [f, setF] = useState({
    nameSi: variant?.nameSi ?? "", nameEn: variant?.nameEn ?? "", nameTa: variant?.nameTa ?? "",
    colorHex: variant?.colorHex ?? "#e58bb1",
    price: variant?.priceLkr != null ? String(variant.priceLkr) : "",
    stock: variant?.stock != null ? String(variant.stock) : "",
    stockStatus: variant?.stockStatus ?? "unknown" as "unknown" | "in" | "limited" | "out",
    active: variant?.active ?? true, sortOrder: variant?.sortOrder ?? 99,
  });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const set = (k: keyof typeof f, v: string | boolean | number) => setF((cur) => ({ ...cur, [k]: v }));
  const save = useMutation({
    mutationFn: () => api.saveVariant({
      id: variant?.id ?? null, productId: product.id,
      nameSi: f.nameSi.trim(), nameEn: f.nameEn.trim(), nameTa: f.nameTa.trim(),
      colorHex: f.colorHex,
      priceLkr: f.price.trim() ? Number(f.price) : null,
      stock: f.stock.trim() ? Number(f.stock) : null,
      stockStatus: f.stockStatus, active: f.active, sortOrder: f.sortOrder,
    }),
    onSuccess: onDone,
  });
  const del = useMutation({
    mutationFn: () => api.deleteVariant({ id: variant?.id ?? 0 }),
    onSuccess: onDone,
  });
  const photo = useMutation({
    mutationFn: async (file: File) => {
      const { dataBase64, mimeType } = await fileToBase64(file);
      return api.setVariantPhoto({ id: variant?.id ?? 0, dataBase64, mimeType });
    },
    onSuccess: onDone,
  });
  const img = variant ? imgOf(variant.imageUrl, variant.imageKey) : null;
  const vname = variant?.nameSi ?? "අලුත් පාට";
  return (
    <div className="rounded-2xl bg-[var(--bg)] p-4 ring-1 ring-[var(--border)]">
      <div className="flex flex-wrap items-center gap-3">
        {img
          ? <img src={img} alt="" className="h-14 w-14 rounded-xl object-cover" />
          : <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-[var(--sage)]" aria-hidden>✿</span>}
        <span aria-hidden className="h-6 w-6 rounded-full ring-1 ring-black/20" style={{ background: f.colorHex }} />
        <strong className="font-display text-lg">{vname}</strong>
        {variant && (
          <label className={`${ghostCls} cursor-pointer text-sm`}>
            📷 ඡායාරූපය
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only"
              aria-label={`${vname} ඡායාරූපය`}
              onChange={(e: ChangeEvent<HTMLInputElement>) => {
                const file = e.target.files?.[0];
                if (file) photo.mutate(file);
              }} />
          </label>
        )}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Field label="පාට නම (සිංහල) *"><input {...FIELDS.saveVariant.nameSi} aria-label={`${vname} නම සිංහල`} value={f.nameSi} onChange={(e) => set("nameSi", e.target.value)} className={inputCls} /></Field>
        <Field label="Colour (English)"><input {...FIELDS.saveVariant.nameEn} aria-label={`${vname} name English`} value={f.nameEn} onChange={(e) => set("nameEn", e.target.value)} className={inputCls} /></Field>
        <Field label="வண்ணம் (தமிழ்)"><input {...FIELDS.saveVariant.nameTa} aria-label={`${vname} பெயர் தமிழ்`} value={f.nameTa} onChange={(e) => set("nameTa", e.target.value)} className={inputCls} /></Field>
        <Field label="පාට තෝරන්න">
          <input {...FIELDS.saveVariant.colorHex} aria-label={`${vname} පාට`} type="color" value={f.colorHex} onChange={(e) => set("colorHex", e.target.value)} className="h-11 w-full rounded-xl bg-[var(--surface)] px-2 ring-1 ring-[var(--border)]" />
        </Field>
        <Field label="මිල රු. (හිස් නම් මලේ මිල)">
          <input {...FIELDS.saveVariant.priceLkr} aria-label={`${vname} මිල`} inputMode="numeric" value={f.price}
            onChange={(e) => set("price", e.target.value.replace(/\D/g, ""))} className={inputCls} />
        </Field>
        <Field label="තොග ප්‍රමාණය">
          <input {...FIELDS.saveVariant.stock} aria-label={`${vname} තොගය`} inputMode="numeric" value={f.stock}
            onChange={(e) => set("stock", e.target.value.replace(/\D/g, ""))} className={inputCls} />
        </Field>
        <Field label="තොග තත්ත්වය">
          <StockSelect label={`${vname} තොග තත්ත්වය`} value={f.stockStatus} onChange={(v) => set("stockStatus", v)} />
        </Field>
        <label className="flex items-center gap-2 pt-6 font-medium">
          <input type="checkbox" checked={f.active} onChange={(e) => set("active", e.target.checked)} className="h-5 w-5 accent-[#16382A]" />
          පෙන්වන්න
        </label>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={save.isPending || !f.nameSi.trim()} onClick={() => save.mutate()} className={btnCls}>
          {variant ? "💾 සුරකින්න" : "➕ එකතු කරන්න"}
        </button>
        {variant && !confirmDelete && (
          <button type="button" onClick={() => setConfirmDelete(true)}
            className="rounded-full px-4 py-2 font-semibold text-[var(--rose-ink)] ring-1 ring-[var(--rose)]">🗑 අයින් කරන්න</button>
        )}
        {variant && confirmDelete && (
          <>
            <button type="button" disabled={del.isPending} onClick={() => del.mutate()}
              className="rounded-full bg-[var(--rose)] px-4 py-2 font-bold text-[#131914]">ඔව්, අයින් කරන්න</button>
            <button type="button" onClick={() => setConfirmDelete(false)} className={ghostCls}>නැහැ</button>
          </>
        )}
      </div>
    </div>
  );
}

function OrdersTab({ orders }: { orders: Order[] }) {
  const invalidate = useInvalidate();
  const setStatus = useMutation({
    mutationFn: (a: { id: number; status: Order["status"] }) => api.setOrderStatus(a),
    onSuccess: invalidate,
  });
  const statusLabel: Record<Order["status"], string> = {
    new: "🆕 අලුත් (New)", confirmed: "✅ තහවුරු කළා", done: "🏁 ඉවරයි", cancelled: "❌ අවලංගු",
    review: "🔍 සලකා බලමින් (Under Review)", negotiation: "💬 මිල සාකච්ඡාව (Price Negotiation)",
    accepted: "✔ පිළිගත්තා (Accepted)", rejected: "✖ ප්‍රතික්ෂේප කළා (Rejected)",
    completed: "🌿 මිලදී ගැනීම ඉවරයි (Purchase Completed)",
    prepared: "🧮 මිල සූදානම් (Price Prepared)", sent: "📨 යැව්වා (Sent)",
    converted: "🧾 ඇණවුමක් වුණා (Converted to Order)",
  };
  if (orders.length === 0) return <p className="mt-6 text-[var(--dim)]">තවම ඇණවුම් නැහැ.</p>;
  return (
    <div className="mt-4 grid gap-3">
      {orders.map((o) => {
        let items: { nameSi: string; variantSi?: string; qty: number; priceLkr: number | null }[] = [];
        try { items = JSON.parse(o.itemsJson); } catch { items = []; }
        return (
          <article key={o.id} className="rounded-2xl bg-[var(--surface)] p-4 shadow ring-1 ring-[var(--border)]">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="font-display text-lg">{o.ref}</strong>
              <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${o.kind === "supply" ? "bg-[var(--sage-tint)] text-[var(--botanical)]" : "bg-[var(--champagne-tint)] text-[#131914]"}`}>
                {o.kind === "supply" ? "🌿 මල් විකුණන්න ආපු එකක්" : "🌸 ඇණවුමක්"}
              </span>
              <span className="text-sm text-[var(--dim)]">{new Date(o.createdAt).toLocaleString("en-GB")}</span>
              <select aria-label={`${o.ref} තත්ත්වය`} value={o.status}
                onChange={(e) => setStatus.mutate({ id: o.id, status: e.target.value as Order["status"] })}
                className="ml-auto h-10 rounded-full bg-[var(--bg)] px-3 font-medium ring-1 ring-[var(--border)]">
                {(Object.keys(statusLabel) as Order["status"][]).map((st) => (
                  <option key={st} value={st}>{statusLabel[st]}</option>
                ))}
              </select>
            </div>
            <p className="mt-2 font-medium">{o.customerName} · 📞 {o.customerPhone}
              <a className="ml-2 font-semibold text-[var(--botanical)] dark:text-[var(--gold-soft)] underline underline-offset-4"
                href={`https://wa.me/94${o.customerPhone.replace(/\D/g, "").replace(/^0/, "")}`} target="_blank" rel="noreferrer">💬 WhatsApp</a>
            </p>
            {o.address && <p className="text-[var(--dim)]">📍 {o.address}</p>}
            <ul className="mt-2 list-inside list-disc">
              {items.map((it, i) => (
                <li key={i}>{it.nameSi}{it.variantSi ? ` — ${it.variantSi}` : ""} × {it.qty}
                  {it.priceLkr != null ? ` = ${fmtLkr(it.priceLkr * it.qty)}` : ""}</li>
              ))}
            </ul>
            {o.totalLkr != null && <p className="mt-1 font-bold">එකතුව: {fmtLkr(o.totalLkr)}</p>}
            {o.note && <p className="mt-1 text-[var(--dim)]">📝 {o.note}</p>}
          </article>
        );
      })}
    </div>
  );
}

function PromosTab({ promos }: { promos: AdminData["promotions"] }) {
  const invalidate = useInvalidate();
  const [f, setF] = useState({ id: null as number | null, titleSi: "", titleEn: "", titleTa: "", bodySi: "", bodyEn: "", bodyTa: "", active: true });
  const save = useMutation({
    mutationFn: () => api.savePromotion(f),
    onSuccess: () => { setF({ id: null, titleSi: "", titleEn: "", titleTa: "", bodySi: "", bodyEn: "", bodyTa: "", active: true }); invalidate(); },
  });
  const del = useMutation({ mutationFn: (id: number) => api.deletePromotion({ id }), onSuccess: invalidate });
  return (
    <div className="mt-4">
      <div className="rounded-3xl bg-[var(--surface)] p-5 shadow ring-1 ring-[var(--border)]">
        <h2 className="font-display text-xl font-bold">{f.id ? "දීමනාව සංස්කරණය" : "🎉 අලුත් දීමනාවක්"}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <Field label="මාතෘකාව (සිංහල) *"><input {...FIELDS.savePromotion.titleSi} aria-label="දීමනා මාතෘකාව සිංහල" value={f.titleSi} onChange={(e) => setF({ ...f, titleSi: e.target.value })} className={inputCls} /></Field>
          <Field label="Title (English)"><input {...FIELDS.savePromotion.titleEn} aria-label="Promo title English" value={f.titleEn} onChange={(e) => setF({ ...f, titleEn: e.target.value })} className={inputCls} /></Field>
          <Field label="தலைப்பு (தமிழ்)"><input {...FIELDS.savePromotion.titleTa} aria-label="Promo title Tamil" value={f.titleTa} onChange={(e) => setF({ ...f, titleTa: e.target.value })} className={inputCls} /></Field>
          <Field label="විස්තරය (සිංහල)"><input {...FIELDS.savePromotion.bodySi} aria-label="දීමනා විස්තරය සිංහල" value={f.bodySi} onChange={(e) => setF({ ...f, bodySi: e.target.value })} className={inputCls} /></Field>
          <Field label="Details (English)"><input {...FIELDS.savePromotion.bodyEn} aria-label="Promo details English" value={f.bodyEn} onChange={(e) => setF({ ...f, bodyEn: e.target.value })} className={inputCls} /></Field>
          <Field label="விளக்கம் (தமிழ்)"><input {...FIELDS.savePromotion.bodyTa} aria-label="Promo details Tamil" value={f.bodyTa} onChange={(e) => setF({ ...f, bodyTa: e.target.value })} className={inputCls} /></Field>
        </div>
        <label className="mt-3 flex items-center gap-2 font-medium">
          <input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} className="h-5 w-5 accent-[#16382A]" />
          සාප්පුවේ පෙන්වන්න
        </label>
        <button type="button" disabled={save.isPending || !f.titleSi.trim()} onClick={() => save.mutate()} className={`${btnCls} mt-4`}>
          💾 සුරකින්න
        </button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {promos.map((p) => (
          <div key={p.id} className="rounded-2xl bg-[var(--surface)] p-4 shadow ring-1 ring-[var(--border)]">
            <p className="font-display text-lg font-bold">{p.titleSi} {!p.active && <span className="text-sm text-[var(--dim)]">(හංගලා)</span>}</p>
            {p.bodySi && <p className="text-[var(--dim)]">{p.bodySi}</p>}
            <div className="mt-2 flex gap-2">
              <button type="button" className={ghostCls}
                onClick={() => setF({ id: p.id, titleSi: p.titleSi, titleEn: p.titleEn, titleTa: p.titleTa, bodySi: p.bodySi, bodyEn: p.bodyEn, bodyTa: p.bodyTa, active: p.active })}>
                ✏️ සංස්කරණය
              </button>
              <button type="button" className="rounded-full px-4 py-2 font-semibold text-[var(--rose-ink)] ring-1 ring-[var(--rose)]"
                onClick={() => del.mutate(p.id)}>🗑 අයින් කරන්න</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function GalleryTab({ gallery }: { gallery: AdminData["gallery"] }) {
  const invalidate = useInvalidate();
  const [caption, setCaption] = useState("");
  const add = useMutation({
    mutationFn: async (file: File) => {
      const { dataBase64, mimeType } = await fileToBase64(file);
      return api.addGalleryPhoto({ dataBase64, mimeType, caption: caption.trim() });
    },
    onSuccess: () => { setCaption(""); invalidate(); },
  });
  const del = useMutation({ mutationFn: (id: number) => api.deleteGalleryPhoto({ id }), onSuccess: invalidate });
  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-end gap-3 rounded-3xl bg-[var(--surface)] p-5 shadow ring-1 ring-[var(--border)]">
        <div className="min-w-56 flex-1">
          <Field label="ඡායාරූපයේ විස්තරය (අවශ්‍ය නම්)">
            <input {...FIELDS.addGalleryPhoto.caption} aria-label="ඡායාරූප විස්තරය" value={caption} onChange={(e) => setCaption(e.target.value)} className={inputCls} />
          </Field>
        </div>
        <label className={`${btnCls} cursor-pointer`}>
          📷 ඡායාරූපයක් දාන්න
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label="ගැලරි ඡායාරූපය"
            onChange={(e: ChangeEvent<HTMLInputElement>) => {
              const file = e.target.files?.[0];
              if (file) add.mutate(file);
            }} />
        </label>
        {add.isPending && <span>දාමින්…</span>}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {gallery.map((g) => (
          <figure key={g.id} className="overflow-hidden rounded-2xl bg-[var(--surface)] shadow ring-1 ring-[var(--border)]">
            <img src={g.url} alt={g.caption} className="aspect-square w-full object-cover" />
            <figcaption className="flex items-center gap-2 px-3 py-2">
              <span className="min-w-0 flex-1 truncate text-sm">{g.caption}</span>
              <button type="button" aria-label={`ඡායාරූපය අයින් කරන්න ${g.caption}`}
                onClick={() => del.mutate(g.id)} className="text-[var(--rose-ink)]">🗑</button>
            </figcaption>
          </figure>
        ))}
      </div>
      {gallery.length === 0 && <p className="mt-4 text-[var(--dim)]">තවම ඡායාරූප නැහැ. සාප්පුවේ ඇත්ත ඡායාරූප දාන්න.</p>}
    </div>
  );
}

function SettingsTab({ settings }: { settings: Record<string, string> }) {
  const invalidate = useInvalidate();
  const [f, setF] = useState({ ...settings });
  const [saved, setSaved] = useState(false);
  const save = useMutation({
    mutationFn: () => api.saveSettings({ values: f }),
    onSuccess: () => { setSaved(true); invalidate(); setTimeout(() => setSaved(false), 2000); },
  });
  const field = (key: string, label: string) => (
    <Field label={label}>
      <input aria-label={label} value={f[key] ?? ""} onChange={(e) => setF({ ...f, [key]: e.target.value })} className={inputCls} />
    </Field>
  );
  return (
    <div className="mt-4 rounded-3xl bg-[var(--surface)] p-5 shadow ring-1 ring-[var(--border)]">
      <h2 className="font-display text-xl font-bold">⚙️ සාප්පුවේ සැකසුම්</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {field("announcementSi", "උඩින් පෙන්වන පණිවිඩය (සිංහල)")}
        {field("announcementEn", "Announcement (English)")}
        {field("announcementTa", "அறிவிப்பு (தமிழ்)")}
        {field("heroTitleSi", "මුල් පිටුවේ ලොකු මාතෘකාව (සිංහල)")}
        {field("heroTitleEn", "Hero title (English)")}
        {field("heroTitleTa", "முகப்புத் தலைப்பு (தமிழ்)")}
        {field("phone1", "දුරකථන අංකය 1")}
        {field("phone2", "දුරකථන අංකය 2")}
        {field("whatsapp", "WhatsApp අංකය (94…)")}
        {field("addressSi", "ලිපිනය (සිංහල)")}
        {field("addressEn", "Address (English)")}
        {field("addressTa", "முகவரி (தமிழ்)")}
        {field("welcomeSi", "පිළිගැනීමේ මාතෘකාව (සිංහල)")}
        {field("welcomeEn", "Welcome headline (English)")}
        {field("welcomeTa", "வரவேற்புத் தலைப்பு (தமிழ்)")}
        {field("bouquetHeadlineSi", "කළඹ මාතෘකාව (සිංහල)")}
        {field("bouquetHeadlineEn", "Bouquet headline (English)")}
        {field("bouquetHeadlineTa", "பூங்கொத்துத் தலைப்பு (தமிழ்)")}
        {field("storyHeadlineSi", "කතාවේ මාතෘකාව (සිංහල)")}
        {field("storyHeadlineEn", "Story headline (English)")}
        {field("storyHeadlineTa", "கதைத் தலைப்பு (தமிழ்)")}
        {field("quoteSi", "උපුටා දැක්වීම (සිංහල)")}
        {field("quoteEn", "Quotation (English)")}
        {field("quoteTa", "மேற்கோள் (தமிழ்)")}
        {field("hoursSi", "විවෘත වේලාවන් (සිංහල)")}
        {field("hoursEn", "Opening hours (English)")}
        {field("hoursTa", "திறந்திருக்கும் நேரம் (தமிழ்)")}
      </div>
      <button type="button" disabled={save.isPending} onClick={() => save.mutate()} className={`${btnCls} mt-5 px-8 py-3 text-lg`}>
        {saved ? "සුරැකුණා ✓" : "💾 සුරකින්න"}
      </button>
      <ChangeAdminPassword />
    </div>
  );
}

function ChangeAdminPassword() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const change = useMutation({
    mutationFn: () => api.setAdminPassword({ password: next, currentPassword: current }),
    onSuccess: (r) => {
      setAdminToken(r.token);
      setCurrent(""); setNext(""); setConfirm("");
      setMsg("Password එක වෙනස් වුණා ✓");
      setTimeout(() => setMsg(""), 3000);
    },
    onError: (e) => setError(e instanceof Error ? e.message : "වැරදුණා. ආයෙත් උත්සාහ කරන්න."),
  });
  const go = () => {
    setError(""); setMsg("");
    if (!current) { setError("දැන් තියෙන password එක දාන්න."); return; }
    if (next.length < 6) { setError("අලුත් password එකට අකුරු/අංක 6ක්වත් දාන්න."); return; }
    if (next !== confirm) { setError("අලුත් password දෙක එක වගේ නැහැ."); return; }
    change.mutate();
  };
  return (
    <div className="mt-8 border-t border-[var(--border)] pt-6">
      <h3 className="font-display text-xl font-bold">🔒 Admin password එක වෙනස් කරන්න</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Field label="දැන් තියෙන password එක">
          <input {...FIELDS.setAdminPassword.currentPassword} aria-label="දැන් තියෙන password එක" type="password" autoComplete="current-password"
            value={current} onChange={(e) => setCurrent(e.target.value)} className={inputCls} />
        </Field>
        <Field label="අලුත් password එක">
          <input {...FIELDS.setAdminPassword.password} aria-label="අලුත් password එක" type="password" autoComplete="new-password"
            value={next} onChange={(e) => setNext(e.target.value)} className={inputCls} />
        </Field>
        <Field label="අලුත් password එක ආයෙත්">
          <input aria-label="අලුත් password එක ආයෙත්" type="password" autoComplete="new-password"
            value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputCls} />
        </Field>
      </div>
      {error && <p role="alert" className="mt-3 rounded-2xl bg-[var(--rose-tint)] px-4 py-3 font-semibold text-[var(--rose-ink)]">{error}</p>}
      {msg && <p className="mt-3 font-semibold">{msg}</p>}
      <button type="button" disabled={change.isPending} onClick={go} className={`${btnCls} mt-4 px-8 py-3`}>
        {change.isPending ? "වෙනස් කරමින්…" : "🔐 Password එක වෙනස් කරන්න"}
      </button>
    </div>
  );
}

function BouquetsTab({ bouquets }: { bouquets: Bouquet[] }) {
  const invalidate = useInvalidate();
  const blank = {
    id: null as number | null, nameSi: "", nameEn: "", nameTa: "",
    occasionSi: "", occasionEn: "", occasionTa: "",
    descSi: "", descEn: "", descTa: "", price: "",
    stockStatus: "unknown" as "unknown" | "in" | "limited" | "out",
    active: true, sortOrder: 99,
  };
  const [f, setF] = useState(blank);
  const set = (k: keyof typeof f, v: string | boolean | number) => setF((cur) => ({ ...cur, [k]: v }));
  const save = useMutation({
    mutationFn: () => api.saveBouquet({
      id: f.id, nameSi: f.nameSi.trim(), nameEn: f.nameEn.trim(), nameTa: f.nameTa.trim(),
      occasionSi: f.occasionSi.trim(), occasionEn: f.occasionEn.trim(), occasionTa: f.occasionTa.trim(),
      descSi: f.descSi.trim(), descEn: f.descEn.trim(), descTa: f.descTa.trim(),
      priceLkr: f.price.trim() ? Number(f.price) : null,
      stockStatus: f.stockStatus, active: f.active, sortOrder: f.sortOrder,
    }),
    onSuccess: () => { setF(blank); invalidate(); },
  });
  const del = useMutation({ mutationFn: (id: number) => api.deleteBouquet({ id }), onSuccess: invalidate });
  const photo = useMutation({
    mutationFn: async (a: { id: number; file: File }) => {
      const { dataBase64, mimeType } = await fileToBase64(a.file);
      return api.setBouquetPhoto({ id: a.id, dataBase64, mimeType });
    },
    onSuccess: invalidate,
  });
  return (
    <div className="mt-4">
      <div className="rounded-3xl bg-[var(--surface)] p-5 shadow ring-1 ring-[var(--border)]">
        <h2 className="font-display text-xl font-bold">{f.id ? "කළඹ සංස්කරණය" : "💐 අලුත් මල් කළඹක්"}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <Field label="නම (සිංහල) *"><input {...FIELDS.saveBouquet.nameSi} aria-label="කළඹ නම සිංහල" value={f.nameSi} onChange={(e) => set("nameSi", e.target.value)} className={inputCls} /></Field>
          <Field label="Name (English)"><input {...FIELDS.saveBouquet.nameEn} aria-label="Bouquet name English" value={f.nameEn} onChange={(e) => set("nameEn", e.target.value)} className={inputCls} /></Field>
          <Field label="பெயர் (தமிழ்)"><input {...FIELDS.saveBouquet.nameTa} aria-label="Bouquet name Tamil" value={f.nameTa} onChange={(e) => set("nameTa", e.target.value)} className={inputCls} /></Field>
          <Field label="අවස්ථාව (සිංහල)"><input {...FIELDS.saveBouquet.occasionSi} aria-label="අවස්ථාව සිංහල" value={f.occasionSi} onChange={(e) => set("occasionSi", e.target.value)} className={inputCls} /></Field>
          <Field label="Occasion (English)"><input {...FIELDS.saveBouquet.occasionEn} aria-label="Occasion English" value={f.occasionEn} onChange={(e) => set("occasionEn", e.target.value)} className={inputCls} /></Field>
          <Field label="சந்தர்ப்பம் (தமிழ்)"><input {...FIELDS.saveBouquet.occasionTa} aria-label="Occasion Tamil" value={f.occasionTa} onChange={(e) => set("occasionTa", e.target.value)} className={inputCls} /></Field>
          <Field label="විස්තරය (සිංහල)"><input {...FIELDS.saveBouquet.descSi} aria-label="කළඹ විස්තරය සිංහල" value={f.descSi} onChange={(e) => set("descSi", e.target.value)} className={inputCls} /></Field>
          <Field label="Description (English)"><input {...FIELDS.saveBouquet.descEn} aria-label="Bouquet description English" value={f.descEn} onChange={(e) => set("descEn", e.target.value)} className={inputCls} /></Field>
          <Field label="விளக்கம் (தமிழ்)"><input {...FIELDS.saveBouquet.descTa} aria-label="Bouquet description Tamil" value={f.descTa} onChange={(e) => set("descTa", e.target.value)} className={inputCls} /></Field>
          <Field label="මිල රු. (හිස් නම් මිල ඇතුළත් කර නැහැ)">
            <input {...FIELDS.saveBouquet.priceLkr} aria-label="කළඹ මිල" inputMode="numeric" value={f.price}
              onChange={(e) => set("price", e.target.value.replace(/\D/g, ""))} className={inputCls} />
          </Field>
          <Field label="තොග තත්ත්වය">
            <StockSelect label="කළඹ තොග තත්ත්වය" value={f.stockStatus} onChange={(v) => set("stockStatus", v)} />
          </Field>
          <label className="flex items-center gap-2 pt-6 font-medium">
            <input type="checkbox" checked={f.active} onChange={(e) => set("active", e.target.checked)} className="h-5 w-5 accent-[#16382A]" />
            සාප්පුවේ පෙන්වන්න
          </label>
        </div>
        <div className="mt-4 flex gap-2">
          <button type="button" disabled={save.isPending || !f.nameSi.trim()} onClick={() => save.mutate()} className={btnCls}>
            💾 සුරකින්න
          </button>
          {f.id && <button type="button" onClick={() => setF(blank)} className={ghostCls}>අලුත් එකක්</button>}
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {bouquets.map((b) => (
          <div key={b.id} className="rounded-2xl bg-[var(--surface)] p-4 shadow ring-1 ring-[var(--border)]">
            {b.imageUrl && <img src={b.imageUrl} alt="" className="mb-3 aspect-[5/3] w-full rounded-xl object-cover" />}
            <p className="font-display text-lg font-bold">{b.nameSi} {!b.active && <span className="text-sm text-[var(--dim)]">(හංගලා)</span>}</p>
            <p className="text-sm text-[var(--dim)]">
              {b.occasionSi} · {b.priceLkr != null ? fmtLkr(b.priceLkr) : "මිල තවම ඇතුළත් කර නැත"} ·{" "}
              {b.stockStatus === "in" ? "තොග තිබේ" : b.stockStatus === "limited" ? "සීමිතයි" : b.stockStatus === "out" ? "තොග නැත" : "තොගය දාලා නැහැ"}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={ghostCls} onClick={() => setF({
                id: b.id, nameSi: b.nameSi, nameEn: b.nameEn, nameTa: b.nameTa,
                occasionSi: b.occasionSi, occasionEn: b.occasionEn, occasionTa: b.occasionTa,
                descSi: b.descSi, descEn: b.descEn, descTa: b.descTa,
                price: b.priceLkr != null ? String(b.priceLkr) : "",
                stockStatus: b.stockStatus, active: b.active, sortOrder: b.sortOrder,
              })}>✏️ සංස්කරණය</button>
              <label className={`${ghostCls} cursor-pointer`}>
                📷 ඡායාරූපය
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only"
                  aria-label={`${b.nameSi} ඡායාරූපය`}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    const file = e.target.files?.[0];
                    if (file) photo.mutate({ id: b.id, file });
                  }} />
              </label>
              <button type="button" className="rounded-full px-4 py-2 font-semibold text-[var(--rose-ink)] ring-1 ring-[var(--rose)]"
                onClick={() => del.mutate(b.id)}>🗑 අයින් කරන්න</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StockTab({ data }: { data: AdminData }) {
  const queryClient = useQueryClient();
  const [productId, setProductId] = useState(0);
  const [delta, setDelta] = useState("");
  const [reason, setReason] = useState("");
  const adjust = useMutation({
    mutationFn: () => api.adjustStock({
      productId: productId || (data.products[0]?.id ?? 0),
      delta: Number(delta) || 0, reason: reason.trim(),
    }),
    onSuccess: () => {
      setDelta(""); setReason("");
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      queryClient.invalidateQueries({ queryKey: ["shop"] });
    },
  });
  return (
    <section className="grid gap-6">
      <div className="rounded-2xl bg-[var(--surface)] p-5 shadow ring-1 ring-[var(--border)]">
        <h3 className="font-display text-2xl font-bold">📦 තොග ඇතුළත් කිරීම / අඩු කිරීම</h3>
        <p className="mt-1 text-[var(--dim)]">වවන අයගෙන් ගත්ත මල් ඇතුළත් කරන්න (+), විකුණූ/හානි වූ මල් අඩු කරන්න (−).</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <Field label="මල">
            <select aria-label="මල" value={productId || data.products[0]?.id || 0}
              onChange={(e) => setProductId(Number(e.target.value))} className={inputCls}>
              {data.products.map((p) => (
                <option key={p.id} value={p.id}>{p.nameSi} — තොගය: {p.stock ?? "—"}</option>
              ))}
            </select>
          </Field>
          <Field label="ප්‍රමාණය (+ ඇතුළත් / − අඩු)">
            <input {...FIELDS.adjustStock.delta} aria-label="ප්‍රමාණය" inputMode="numeric" placeholder="උදා: 500 හෝ -50"
              value={delta} onChange={(e) => setDelta(e.target.value.replace(/[^0-9-]/g, ""))} className={inputCls} />
          </Field>
          <Field label="හේතුව">
            <input {...FIELDS.adjustStock.reason} aria-label="හේතුව" placeholder="උදා: වවන කෙනාගෙන් ගත්තා"
              value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls} />
          </Field>
          <div className="flex items-end">
            <button type="button" disabled={adjust.isPending || !delta || Number(delta) === 0}
              onClick={() => adjust.mutate()} className={btnCls}>තොගය යාවත්කාලීන කරන්න</button>
          </div>
        </div>
        {adjust.isError && <p role="alert" className="mt-2 font-medium text-[var(--rose-ink)]">වැරදුණා — ආයෙත් උත්සාහ කරන්න.</p>}
      </div>
      <div className="rounded-2xl bg-[var(--surface)] p-5 shadow ring-1 ring-[var(--border)]">
        <h3 className="font-display text-2xl font-bold">වත්මන් තොගය</h3>
        <ul className="mt-3 divide-y divide-[var(--border)]">
          {data.products.map((p) => (
            <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2">
              <span className="font-semibold">{p.nameSi}</span>
              <span className="text-[var(--dim)]">
                තොගය: <strong className="text-[var(--text)]">{p.stock ?? "යාවත්කාලීන නැහැ"}</strong>
                {p.receivedDate && <> · ලැබුණේ {p.receivedDate}</>}
                {p.wholesalePriceLkr != null && <> · තොග {fmtLkr(p.wholesalePriceLkr)}</>}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <BatchForm data={data} />
      <div className="rounded-2xl bg-[var(--surface)] p-5 shadow ring-1 ring-[var(--border)]">
        <h3 className="font-display text-2xl font-bold">තොග ඉතිහාසය</h3>
        {data.movements.length === 0
          ? <p className="mt-2 text-[var(--dim)]">තවම තොග වෙනස්කම් නැහැ.</p>
          : (
            <ul className="mt-3 divide-y divide-[var(--border)]">
              {data.movements.map((m) => (
                <li key={m.id} className="flex flex-wrap justify-between gap-2 py-2">
                  <span><strong>{m.productNameSi}</strong> {m.reason && <span className="text-[var(--dim)]">· {m.reason}</span>}</span>
                  <span className={m.delta > 0 ? "font-bold text-[var(--botanical)] dark:text-[var(--gold-soft)]" : "font-bold text-[var(--rose-ink)]"}>
                    {m.delta > 0 ? "+" : ""}{m.delta} · {new Date(m.createdAt).toLocaleDateString("en-GB")}
                  </span>
                </li>
              ))}
            </ul>
          )}
      </div>
    </section>
  );
}

function BatchForm({ data }: { data: AdminData }) {
  const queryClient = useQueryClient();
  const [productId, setProductId] = useState(0);
  const [supplier, setSupplier] = useState("");
  const [qty, setQty] = useState("");
  const [unit, setUnit] = useState("");
  const [price, setPrice] = useState("");
  const [date, setDate] = useState("");
  const [grade, setGrade] = useState("");
  const add = useMutation({
    mutationFn: () => api.addBatch({
      productId: productId || (data.products[0]?.id ?? 0),
      supplier: supplier.trim(), qty: Number(qty) || 0, unit: unit.trim(),
      purchasePriceLkr: price.trim() ? Number(price) : null,
      receivedDate: date, grade: grade.trim(),
    }),
    onSuccess: () => {
      setSupplier(""); setQty(""); setPrice("");
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      queryClient.invalidateQueries({ queryKey: ["shop"] });
    },
  });
  const low = data.products.filter((p) => p.stockStatus === "limited" || p.stockStatus === "out");
  return (
    <div className="rounded-2xl bg-[var(--surface)] p-5 shadow ring-1 ring-[var(--border)]">
      <h3 className="font-display text-2xl font-bold">🌿 සැපයුම්කරුවෙකුගෙන් මිලදී ගත් තොගය (Batch)</h3>
      {low.length > 0 && (
        <p className="mt-2 rounded-xl bg-[var(--champagne-tint)] px-3 py-2 font-medium text-[#131914] dark:text-[#F7F5EF]">
          ⚠️ තොග අඩු/අවසන්: {low.map((p) => p.nameSi).join(", ")}
        </p>
      )}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Field label="මල">
          <select aria-label="Batch මල" value={productId || data.products[0]?.id || 0}
            onChange={(e) => setProductId(Number(e.target.value))} className={inputCls}>
            {data.products.map((p) => <option key={p.id} value={p.id}>{p.nameSi}</option>)}
          </select>
        </Field>
        <Field label="සැපයුම්කරු"><input {...FIELDS.addBatch.supplier} aria-label="සැපයුම්කරු" value={supplier} onChange={(e) => setSupplier(e.target.value)} className={inputCls} /></Field>
        <Field label="ප්‍රමාණය"><input {...FIELDS.addBatch.qty} aria-label="Batch ප්‍රමාණය" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/[^0-9]/g, ""))} className={inputCls} /></Field>
        <Field label="ඒකකය"><input {...FIELDS.addBatch.unit} aria-label="Batch ඒකකය" placeholder="මලක් / මිටියක්" value={unit} onChange={(e) => setUnit(e.target.value)} className={inputCls} /></Field>
        <Field label="මිලදී ගත් මිල (රු.)"><input {...FIELDS.addBatch.purchasePriceLkr} aria-label="මිලදී ගත් මිල" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, ""))} className={inputCls} /></Field>
        <Field label="ලැබුණු දිනය"><input {...FIELDS.addBatch.receivedDate} type="date" aria-label="Batch ලැබුණු දිනය" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} /></Field>
        <Field label="ශ්‍රේණිය"><input {...FIELDS.addBatch.grade} aria-label="Batch ශ්‍රේණිය" value={grade} onChange={(e) => setGrade(e.target.value)} className={inputCls} /></Field>
      </div>
      <button type="button" disabled={add.isPending || !qty} onClick={() => add.mutate()} className={`${btnCls} mt-4`}>
        Batch එක තොගයට දාන්න
      </button>
      {data.batches.length > 0 && (
        <ul className="mt-4 divide-y divide-[var(--border)]">
          {data.batches.map((b) => (
            <li key={b.id} className="flex flex-wrap justify-between gap-2 py-2">
              <span><strong>{b.batchRef}</strong> · {b.productNameSi}{b.supplier && ` · ${b.supplier}`}</span>
              <span className="text-[var(--dim)]">
                {b.qty.toLocaleString("en-US")} {b.unit}
                {b.purchasePriceLkr != null && ` · ${fmtLkr(b.purchasePriceLkr)}`}
                {b.receivedDate && ` · ${b.receivedDate}`}{b.grade && ` · ${b.grade}`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function QualityTab({ data }: { data: AdminData }) {
  const queryClient = useQueryClient();
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin"] });
    queryClient.invalidateQueries({ queryKey: ["shop"] });
  };
  const blank = { id: null as number | null, nameSi: "", nameEn: "", nameTa: "", descSi: "", descEn: "", descTa: "",
    retail: "", wholesale: "", minQty: "", active: true, sortOrder: 0 };
  const [f, setF] = useState(blank);
  const set = (k: keyof typeof f, v: string | boolean | number) => setF((cur) => ({ ...cur, [k]: v }));
  const save = useMutation({
    mutationFn: () => api.saveGrade({
      id: f.id, nameSi: f.nameSi.trim(), nameEn: f.nameEn.trim(), nameTa: f.nameTa.trim(),
      descSi: f.descSi.trim(), descEn: f.descEn.trim(), descTa: f.descTa.trim(),
      retailPriceLkr: f.retail.trim() ? Number(f.retail) : null,
      wholesalePriceLkr: f.wholesale.trim() ? Number(f.wholesale) : null,
      minQty: f.minQty.trim() ? Number(f.minQty) : null,
      active: f.active, sortOrder: f.sortOrder,
    }),
    onSuccess: () => { setF(blank); invalidate(); },
  });
  const del = useMutation({ mutationFn: (id: number) => api.deleteGrade({ id }), onSuccess: invalidate });
  const photo = useMutation({
    mutationFn: async (a: { id: number; file: File }) => {
      const { dataBase64, mimeType } = await fileToBase64(a.file);
      return api.setGradePhoto({ id: a.id, dataBase64, mimeType });
    },
    onSuccess: invalidate,
  });
  const quotes = data.orders.filter((o) => o.kind === "quote");
  return (
    <section className="grid gap-6">
      <div className="rounded-2xl bg-[var(--surface)] p-5 shadow ring-1 ring-[var(--border)]">
        <h3 className="font-display text-2xl font-bold">⭐ ගුණාත්මක ශ්‍රේණි (Premium / Standard / Economy / Custom)</h3>
        <ul className="mt-4 divide-y divide-[var(--border)]">
          {data.grades.map((g) => (
            <li key={g.id} className="flex flex-wrap items-center gap-3 py-3">
              {g.imageUrl && <img src={g.imageUrl} alt={g.nameSi} className="h-14 w-14 rounded-xl object-cover" />}
              <span className="min-w-48 flex-1">
                <strong>{g.nameSi}</strong>
                <span className="block text-sm text-[var(--dim)]">
                  සිල්ලර {g.retailPriceLkr != null ? fmtLkr(g.retailPriceLkr) : "—"} · තොග {g.wholesalePriceLkr != null ? fmtLkr(g.wholesalePriceLkr) : "—"}
                  {g.minQty != null && ` · අවම ${g.minQty}`}{!g.active && " · අක්‍රියයි"}
                </span>
              </span>
              <label className="cursor-pointer rounded-full px-3 py-2 ring-1 ring-[var(--border)]">
                🖼 ඡායාරූපය
                <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" aria-label={`${g.nameSi} ඡායාරූපය`}
                  onChange={(e) => { const file = e.target.files?.[0]; if (file) photo.mutate({ id: g.id, file }); }} />
              </label>
              <button type="button" className={ghostCls} onClick={() => setF({
                id: g.id, nameSi: g.nameSi, nameEn: g.nameEn, nameTa: g.nameTa,
                descSi: g.descSi, descEn: g.descEn, descTa: g.descTa,
                retail: g.retailPriceLkr != null ? String(g.retailPriceLkr) : "",
                wholesale: g.wholesalePriceLkr != null ? String(g.wholesalePriceLkr) : "",
                minQty: g.minQty != null ? String(g.minQty) : "",
                active: g.active, sortOrder: g.sortOrder,
              })}>සංස්කරණය</button>
              <button type="button" className="rounded-full px-3 py-2 text-[var(--rose-ink)] ring-1 ring-[var(--border)]"
                onClick={() => del.mutate(g.id)}>මකන්න</button>
            </li>
          ))}
        </ul>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <Field label="නම (සිංහල)"><input {...FIELDS.saveGrade.nameSi} aria-label="ශ්‍රේණියේ නම සිංහල" value={f.nameSi} onChange={(e) => set("nameSi", e.target.value)} className={inputCls} /></Field>
          <Field label="Name (English)"><input {...FIELDS.saveGrade.nameEn} aria-label="Grade name English" value={f.nameEn} onChange={(e) => set("nameEn", e.target.value)} className={inputCls} /></Field>
          <Field label="பெயர் (தமிழ்)"><input {...FIELDS.saveGrade.nameTa} aria-label="Grade name Tamil" value={f.nameTa} onChange={(e) => set("nameTa", e.target.value)} className={inputCls} /></Field>
          <Field label="විස්තරය (සිංහල)"><input {...FIELDS.saveGrade.descSi} aria-label="ශ්‍රේණියේ විස්තරය" value={f.descSi} onChange={(e) => set("descSi", e.target.value)} className={inputCls} /></Field>
          <Field label="සිල්ලර මිල (රු.)"><input {...FIELDS.saveGrade.retailPriceLkr} aria-label="ශ්‍රේණියේ සිල්ලර මිල" inputMode="numeric" value={f.retail} onChange={(e) => set("retail", e.target.value.replace(/[^0-9]/g, ""))} className={inputCls} /></Field>
          <Field label="තොග මිල (රු.)"><input {...FIELDS.saveGrade.wholesalePriceLkr} aria-label="ශ්‍රේණියේ තොග මිල" inputMode="numeric" value={f.wholesale} onChange={(e) => set("wholesale", e.target.value.replace(/[^0-9]/g, ""))} className={inputCls} /></Field>
          <Field label="අවම ප්‍රමාණය"><input {...FIELDS.saveGrade.minQty} aria-label="ශ්‍රේණියේ අවම ප්‍රමාණය" inputMode="numeric" value={f.minQty} onChange={(e) => set("minQty", e.target.value.replace(/[^0-9]/g, ""))} className={inputCls} /></Field>
          <label className="flex items-center gap-2 font-medium">
            <input type="checkbox" checked={f.active} onChange={(e) => set("active", e.target.checked)} className="h-5 w-5 accent-[#16382A]" />
            පෙන්වන්න
          </label>
        </div>
        <button type="button" disabled={save.isPending || !f.nameSi.trim()} onClick={() => save.mutate()} className={`${btnCls} mt-4`}>
          {f.id ? "ශ්‍රේණිය යාවත්කාලීන කරන්න" : "අලුත් ශ්‍රේණියක් දාන්න"}
        </button>
      </div>
      <div className="rounded-2xl bg-[var(--surface)] p-5 shadow ring-1 ring-[var(--border)]">
        <h3 className="font-display text-2xl font-bold">🧮 මිල ගණන් විමසීම් ({quotes.length})</h3>
        {quotes.length === 0
          ? <p className="mt-2 text-[var(--dim)]">තවම මිල විමසීම් නැහැ. ඇණවුම් ටැබ් එකෙන් තත්ත්වය වෙනස් කරන්න පුළුවන්.</p>
          : (
            <ul className="mt-3 divide-y divide-[var(--border)]">
              {quotes.map((o) => (
                <li key={o.id} className="flex flex-wrap justify-between gap-2 py-2">
                  <span><strong>{o.ref}</strong> · {o.customerName} · {o.customerPhone}</span>
                  <span className="text-[var(--dim)]">{o.note} · {o.status}</span>
                </li>
              ))}
            </ul>
          )}
      </div>
    </section>
  );
}
