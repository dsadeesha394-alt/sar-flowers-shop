import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type ApiResponse } from "./api";
import { T, type Lang } from "./i18n";
import { FLOWER_IMAGES, HERO, HERO_BOUQUETS, HERO_LEFT_FLOWERS, STORY } from "./images";
import { Admin } from "./Admin";
import { actionFields } from "./fields";
import type { Actions } from "../server/src/actions";

const FIELDS = actionFields<typeof Actions>();

type Shop = ApiResponse<typeof api, "getShop">;
export type Product = Shop["products"][number];
export type Variant = Product["variants"][number];

export type Bouquet = Shop["bouquets"][number];
export type Grade = Shop["grades"][number];
export type CartLine = {
  key: string;
  labelSi: string; labelEn: string; labelTa: string;
  img: string | null; price: number | null; qty: number;
  orderItem: { productId: number | null; variantId: number | null; bouquetId: number | null; customLabel: string; qty: number };
};
export function lineLabel(l: CartLine, lang: Lang) {
  return lang === "en" ? l.labelEn : lang === "ta" ? l.labelTa : l.labelSi;
}

export function productName(p: Product, lang: Lang) {
  return lang === "en" ? p.nameEn : lang === "ta" ? p.nameTa : p.nameSi;
}
export function variantName(v: Variant, lang: Lang) {
  return lang === "en" ? v.nameEn : lang === "ta" ? v.nameTa : v.nameSi;
}
function productDesc(p: Product, lang: Lang) {
  return lang === "en" ? p.descEn : lang === "ta" ? p.descTa : p.descSi;
}
function productUnit(p: Product, lang: Lang) {
  return lang === "en" ? p.unitEn : lang === "ta" ? p.unitTa : p.unitSi;
}
export function imgOf(imageUrl: string | null, imageKey: string | null): string | null {
  if (imageUrl) return imageUrl;
  if (imageKey && FLOWER_IMAGES[imageKey]) return FLOWER_IMAGES[imageKey];
  return null;
}
export const fmtLkr = (n: number) => `රු. ${n.toLocaleString("en-US")}`;

export function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { el.classList.add("in"); io.disconnect(); } }),
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

/**
 * Home hero decoration: real flower photos only, behind the content.
 * Right: three very beautiful real flower bouquets as arch-shaped
 * photos (owner instruction 2026-12-29: remove the flowers placed on
 * the right side and put a few very beautiful bouquets there instead —
 * the earlier seven-poster-flower circle cluster is gone). Left: real
 * gerbera, rose and daisy photos where the drawn botanical sprig used
 * to be. Opacity starts high and fades down as the visitor scrolls
 * down the page, coming back up when they scroll back to the top.
 */
function HomeFlowerDecor() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = window.innerWidth >= 1024 ? 0.68 : window.innerWidth >= 640 ? 0.6 : 0.52;
      if (reduced) {
        el.style.opacity = String(max);
        return;
      }
      const heroHeight = el.parentElement?.clientHeight ?? window.innerHeight;
      const range = Math.max(320, heroHeight * 0.75);
      const progress = Math.min(1, Math.max(0, window.scrollY / range));
      el.style.opacity = String(max + (0.05 - max) * progress);
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  const soft =
    "absolute aspect-square rounded-full object-cover [mask-image:radial-gradient(circle,black_56%,transparent_72%)]";
  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-0 select-none"
      style={{ opacity: 0.52 }}
    >
      {/* Left: real gerbera / rose / daisy photos, mostly off the edge
          and a touch fainter so the heading stays easy to read. */}
      <div className="absolute -left-36 top-14 h-72 w-56 opacity-75 sm:-left-28 sm:top-16 sm:h-80 sm:w-64 lg:-left-20 lg:top-20 lg:h-96 lg:w-72">
        <img src={HERO_LEFT_FLOWERS.gerberaPink} alt="" className={`${soft} left-[30%] top-[0%] w-[62%] object-top lg:left-[0%]`} />
        <img src={HERO_LEFT_FLOWERS.rosePink} alt="" className={`${soft} right-[0%] top-[36%] w-[54%]`} />
        <img src={HERO_LEFT_FLOWERS.daisy} alt="" className={`${soft} bottom-[0%] left-[45%] w-[46%] lg:left-[8%]`} />
      </div>
      {/* Right: three very beautiful real flower bouquets (arch-shaped
          photos, gently overlapping) instead of the earlier flower
          cluster the owner asked to remove. */}
      <div className="absolute -right-28 top-0 h-[430px] w-[360px] sm:-right-20 sm:h-[500px] sm:w-[480px] lg:-right-8 lg:h-[580px] lg:w-[660px]">
        <img src={HERO_BOUQUETS.bouquetGerbera} alt=""
          className="absolute left-[0%] top-[15%] aspect-[3/4] w-[43%] -rotate-6 rounded-b-[2rem] rounded-t-[999px] object-cover shadow-[0_24px_50px_rgba(22,56,42,0.30)] ring-4 ring-[var(--ivory)]" />
        <img src={HERO_BOUQUETS.bouquetLilyRose} alt=""
          className="absolute right-[3%] top-[0%] aspect-[3/4] w-[54%] rotate-3 rounded-b-[2rem] rounded-t-[999px] object-cover object-[50%_36%] shadow-[0_28px_56px_rgba(22,56,42,0.32)] ring-4 ring-[var(--ivory)]" />
        <img src={HERO_BOUQUETS.bouquetWhitePink} alt=""
          className="absolute bottom-[0%] right-[34%] aspect-[3/4] w-[41%] -rotate-2 rounded-b-[2rem] rounded-t-[999px] object-cover object-[50%_28%] shadow-[0_24px_50px_rgba(22,56,42,0.30)] ring-4 ring-[var(--ivory)]" />
      </div>
    </div>
  );
}

export function Wordmark({ size = "md", light = true }: { size?: "sm" | "md" | "lg"; light?: boolean }) {
  // Great Vibes script: larger sizes than the old serif wordmark, and
  // "Flowers Shop" on one title-case script line so it stays readable
  // in the small header size too.
  const main = size === "lg" ? "text-7xl" : size === "md" ? "text-4xl" : "text-[23px]";
  const sub = size === "lg" ? "text-4xl" : size === "md" ? "text-2xl" : "text-[16px]";
  const color = light ? "text-[#F7F5EF]" : "text-[var(--green)]";
  const sarColor = light ? "text-[var(--gold-soft)]" : "text-[var(--green)]";
  return (
    <span className={`inline-flex items-center ${color}`} role="img" aria-label="S.A.R Flowers Shop">
      <span className="flex flex-col leading-none">
        <span className={`brand-sar whitespace-nowrap ${sarColor} ${main}`}>S.A.R</span>
        <span className={`brand-shop whitespace-nowrap ${sub}`}>Flowers Shop</span>
      </span>
    </span>
  );
}

export function BotanicalDivider() {
  return (
    <div aria-hidden className="flex max-w-md items-center gap-3 py-2 text-[var(--champagne)]">
      <span className="h-px flex-1 bg-current opacity-50" />
      <svg viewBox="0 0 64 24" className="h-6 w-16">
        <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
          <path d="M2 12 H22 M42 12 H62" />
          <path d="M32 20 C32 14 32 10 32 7" />
          <path d="M32 15 C27 14 24 11 23 7 C28 8 31 11 32 15 Z" fill="rgba(198,167,107,.22)" />
          <path d="M32 13 C37 12 40 9 41 5 C36 6 33 9 32 13 Z" fill="rgba(217,165,161,.35)" />
          <circle cx="32" cy="4" r="2" fill="currentColor" stroke="none" />
        </g>
      </svg>
      <span className="h-px flex-1 bg-current opacity-50" />
    </div>
  );
}

export function BotanicalSprig({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 200" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M60 196 C58 150 62 104 60 58" />
      <path d="M60 150 C38 146 24 132 18 108 C40 112 55 126 60 150 Z" fill="currentColor" fillOpacity="0.14" />
      <path d="M61 122 C83 118 97 104 103 80 C81 84 66 98 61 122 Z" fill="currentColor" fillOpacity="0.14" />
      <path d="M60 96 C42 92 31 81 27 64 C44 68 56 78 60 96 Z" fill="currentColor" fillOpacity="0.10" />
      <circle cx="60" cy="38" r="13" />
      <path d="M60 12 v10 M38 20 l7 8 M82 20 l-7 8 M34 42 h11 M75 42 h11" />
      <circle cx="60" cy="38" r="4.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

function StockBadge({ status, lang }: { status: "unknown" | "in" | "limited" | "out"; lang: Lang }) {
  const t = T[lang];
  const cls = status === "in"
    ? "bg-[var(--botanical)] text-[#F7F5EF]"
    : status === "limited"
      ? "bg-[var(--champagne)] text-[#131914]"
      : status === "out"
        ? "bg-[var(--rose)] text-[#131914]"
        : "bg-[#131914]/70 text-[#F7F5EF]";
  const label = status === "in" ? `● ${t.inStock}` : status === "limited" ? `● ${t.limitedStock}` : status === "out" ? `● ${t.outStock}` : t.stockUnknown;
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>{label}</span>;
}

function ProductCard({ p, lang, onAdd, big = false, onView, mode = "retail" }: {
  p: Product; lang: Lang; big?: boolean; mode?: "retail" | "wholesale";
  onAdd: (p: Product, v: Variant | null, qty: number) => void;
  onView?: (p: Product) => void;
}) {
  const t = T[lang];
  const [variantId, setVariantId] = useState<number | null>(p.variants[0]?.id ?? null);
  const [qty, setQty] = useState(10);
  const [justAdded, setJustAdded] = useState(false);
  const variant = p.variants.find((v) => v.id === variantId) ?? null;
  const img = variant ? (imgOf(variant.imageUrl, variant.imageKey) ?? imgOf(p.imageUrl, p.imageKey)) : imgOf(p.imageUrl, p.imageKey);
  const price = mode === "wholesale"
    ? (p.wholesalePriceLkr ?? variant?.priceLkr ?? p.priceLkr)
    : (variant?.priceLkr ?? p.priceLkr);
  const status = variant && variant.stockStatus !== "unknown" ? variant.stockStatus : p.stockStatus;
  const out = status === "out";

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.9rem] bg-[var(--surface)] shadow-[0_18px_44px_rgba(36,70,56,0.13)] ring-1 ring-[var(--border)]">
      <div className={`relative overflow-hidden ${big ? "aspect-[4/3]" : "aspect-[5/4]"}`}>
        {img ? (
          <img src={img} alt={`${productName(p, lang)}${variant ? ` — ${variantName(variant, lang)}` : ""}`}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" loading="lazy" />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[var(--sage-tint)] text-[var(--green)]">
            <span aria-hidden className="text-4xl">✿</span>
            <span className="text-sm font-medium">{t.photoSoon}</span>
          </div>
        )}
        <div className="absolute left-3 top-3"><StockBadge status={status} lang={lang} /></div>
        {out && <div className="absolute inset-0 bg-white/35" aria-hidden />}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div>
          <p className="brand-flowers text-[22px] leading-none text-[var(--green)] dark:text-[var(--gold-soft)]">{p.nameEn}</p>
          <span aria-hidden className="mt-1.5 block h-0.5 w-10 rounded-full bg-[var(--rose)]" />
          <h3 className={`font-display font-bold leading-snug text-[var(--green)] dark:text-[var(--gold-soft)] ${big ? "text-4xl" : "text-2xl"}`}>{productName(p, lang)}</h3>
          {(lang === "en" ? p.captionEn : lang === "ta" ? p.captionTa : p.captionSi) && (
            <p className="font-display mt-0.5 text-lg font-medium text-[var(--dim)]">
              {lang === "en" ? p.captionEn : lang === "ta" ? p.captionTa : p.captionSi}
            </p>
          )}
        </div>
        {productDesc(p, lang) && <p className="font-desc text-base text-[var(--dim)]">{productDesc(p, lang)}</p>}
        {(p.grade || p.stemLength || p.stock != null || p.receivedDate || p.wholesaleMinQty != null) && (
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-2xl bg-[var(--sage-tint)] px-3 py-2 text-sm">
            {p.grade && <div className="flex justify-between gap-2"><dt className="text-[var(--dim)]">{t.grade}</dt><dd className="font-semibold">{p.grade}</dd></div>}
            {p.stemLength && <div className="flex justify-between gap-2"><dt className="text-[var(--dim)]">{t.stemLength}</dt><dd className="font-semibold">{p.stemLength}</dd></div>}
            {p.stock != null && <div className="flex justify-between gap-2"><dt className="text-[var(--dim)]">{t.available}</dt><dd className="font-semibold">{p.stock.toLocaleString("en-US")}</dd></div>}
            {p.wholesaleMinQty != null && <div className="flex justify-between gap-2"><dt className="text-[var(--dim)]">{t.minQty} ({t.wholesale})</dt><dd className="font-semibold">{p.wholesaleMinQty.toLocaleString("en-US")}</dd></div>}
            {p.receivedDate && <div className="flex justify-between gap-2"><dt className="text-[var(--dim)]">{t.received}</dt><dd className="font-semibold">{p.receivedDate}</dd></div>}
          </dl>
        )}

        {p.variants.length > 0 && (
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--dim)]">{t.colours}</p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={`${productName(p, lang)} ${t.colours}`}>
              {p.variants.map((v) => (
                <button key={v.id} type="button" onClick={() => { setVariantId(v.id); onView?.(p); }}
                  aria-pressed={variantId === v.id}
                  className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm transition ${
                    variantId === v.id
                      ? "border-[var(--green)] bg-[var(--green)] font-semibold text-[#F7F5EF]"
                      : "border-[var(--border)] bg-transparent text-[var(--text)]"
                  }`}>
                  <span aria-hidden className="h-3.5 w-3.5 rounded-full ring-1 ring-black/20" style={{ background: v.colorHex }} />
                  {variantName(v, lang)}
                  {v.stockStatus === "out" && <span aria-hidden className="text-[#B91C1C]">✕</span>}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-auto pt-2">
          {price != null ? (
            <p className="text-lg font-bold text-[var(--green)] dark:text-[var(--gold-soft)]">
              <span className="mr-1 text-sm font-semibold text-[var(--rose-ink)]">{mode === "wholesale" ? t.wholesalePrice : t.retailPrice}:</span>
              {fmtLkr(price)} <span className="text-sm font-medium text-[var(--dim)]">/ {productUnit(p, lang)}</span>
            </p>
          ) : (
            <p className="text-sm font-semibold text-[var(--rose-ink)]">{t.priceNotSet} · {t.askPrice}</p>
          )}
          <div className="mt-2 flex items-center gap-2">
            <div className="flex items-center rounded-full ring-1 ring-[var(--border)]">
              <button type="button" aria-label={`${productName(p, lang)} −`} className="h-10 w-10 text-lg"
                onClick={() => setQty((q) => Math.max(1, q - 5))}>−</button>
              <input aria-label={`${productName(p, lang)} ${t.qty}`} inputMode="numeric"
                className="w-14 bg-transparent text-center font-semibold outline-none"
                value={qty}
                onChange={(e) => setQty(Math.max(1, Math.min(100000, Number(e.target.value.replace(/\D/g, "")) || 1)))} />
              <button type="button" aria-label={`${productName(p, lang)} +`} className="h-10 w-10 text-lg"
                onClick={() => setQty((q) => q + 5)}>+</button>
            </div>
            <button type="button" disabled={out}
              onClick={() => { onAdd(p, variant, qty); setJustAdded(true); setTimeout(() => setJustAdded(false), 1600); }}
              className="h-11 flex-1 rounded-full bg-[var(--green)] font-semibold text-[#F7F5EF] transition hover:brightness-125 disabled:cursor-not-allowed disabled:opacity-40">
              {out ? t.outStock : justAdded ? t.added : t.addToCart}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function App() {
  const queryClient = useQueryClient();
  const [lang, setLang] = useState<Lang>("si");
  const [view, setView] = useState<"shop" | "admin">("shop");
  const [cart, setCart] = useState<CartLine[]>(() => {
    try {
      const raw = localStorage.getItem("sar-cart");
      return raw ? (JSON.parse(raw) as CartLine[]) : [];
    } catch { return []; }
  });
  useEffect(() => {
    try { localStorage.setItem("sar-cart", JSON.stringify(cart)); } catch { /* ignore */ }
  }, [cart]);
  const [recentIds, setRecentIds] = useState<number[]>(() => {
    try { return JSON.parse(localStorage.getItem("sar-recent") ?? "[]") as number[]; } catch { return []; }
  });
  const markViewed = (p: Product) => {
    setRecentIds((cur) => {
      const next = [p.id, ...cur.filter((id) => id !== p.id)].slice(0, 6);
      try { localStorage.setItem("sar-recent", JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [onlyIn, setOnlyIn] = useState(false);
  const [mode, setMode] = useState<"retail" | "wholesale">("retail");
  const [sort, setSort] = useState<"default" | "name" | "price">("default");
  const t = T[lang];

  const shop = useQuery({ queryKey: ["shop"], queryFn: () => api.getShop({}) });
  const data = shop.data;
  const s = data?.settings ?? {};
  const wa = (s.whatsapp || "94719462424").replace(/\D/g, "");
  const waLink = (text: string) => `https://wa.me/${wa}?text=${encodeURIComponent(text)}`;

  const addLine = (line: CartLine) => {
    setCart((cur) => {
      const i = cur.findIndex((l) => l.key === line.key);
      if (i >= 0) {
        const next = [...cur];
        const old = next[i];
        if (old) next[i] = { ...old, qty: old.qty + line.qty, orderItem: { ...old.orderItem, qty: old.qty + line.qty } };
        return next;
      }
      return [...cur, line];
    });
  };
  const addToCart = (p: Product, v: Variant | null, qty: number) => {
    markViewed(p);
    addLine({
      key: `f-${p.id}-${v?.id ?? 0}`,
      labelSi: `${p.nameSi}${v ? ` — ${v.nameSi}` : ""}`,
      labelEn: `${p.nameEn}${v ? ` — ${v.nameEn}` : ""}`,
      labelTa: `${p.nameTa}${v ? ` — ${v.nameTa}` : ""}`,
      img: v ? (imgOf(v.imageUrl, v.imageKey) ?? imgOf(p.imageUrl, p.imageKey)) : imgOf(p.imageUrl, p.imageKey),
      price: v?.priceLkr ?? p.priceLkr, qty,
      orderItem: { productId: p.id, variantId: v?.id ?? null, bouquetId: null, customLabel: "", qty },
    });
  };
  const cartCount = cart.reduce((n, l) => n + l.qty, 0);

  const products = data?.products ?? [];
  const featured = products.filter((p) => p.featured);
  const filteredRest = products.filter((p) => {
    if (onlyIn && !["in", "limited"].includes(p.stockStatus) && !p.variants.some((v) => ["in", "limited"].includes(v.stockStatus))) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return [p.nameSi, p.nameEn, p.nameTa].some((n) => n.toLowerCase().includes(q));
  });
  const announcement = lang === "en" ? s.announcementEn : lang === "ta" ? s.announcementTa : s.announcementSi;
  const heroTitle = lang === "en" ? s.heroTitleEn : lang === "ta" ? s.heroTitleTa : s.heroTitleSi;
  const address = lang === "en" ? s.addressEn : lang === "ta" ? s.addressTa : s.addressSi;
  const hours = lang === "en" ? s.hoursEn : lang === "ta" ? s.hoursTa : s.hoursSi;

  if (view === "admin") {
    return (
      <div lang={lang} className="min-h-screen bg-[var(--bg)]">
        <Admin lang={lang} setLang={setLang} onBack={() => setView("shop")} />
      </div>
    );
  }

  return (
    <div lang={lang} className="min-h-screen bg-[var(--bg)] text-[var(--text)]">

      {/* Top bar */}
      <header className="sticky top-0 z-40 bg-[var(--ivory)]/92 pt-safe text-[var(--green)] shadow-[0_10px_36px_rgba(36,70,56,0.10)] ring-1 ring-[var(--border)] backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-1.5 px-3 py-2.5 sm:gap-2 sm:px-4">
          <a href="#top" aria-label="S.A.R Flowers Shop" className="shrink-0"><Wordmark size="sm" light={false} /></a>
          <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1" role="group" aria-label="Language / භාෂාව / மொழி">
            {(["si", "en", "ta"] as Lang[]).map((l) => (
              <button key={l} type="button" onClick={() => setLang(l)} aria-pressed={lang === l}
                className={`rounded-full px-1.5 py-1 text-[13px] font-semibold sm:px-2.5 sm:text-sm ${lang === l ? "bg-[var(--botanical)] text-[#F7F5EF]" : "text-[var(--green)]"}`}>
                {l === "si" ? "සිං" : l === "en" ? "EN" : "தமிழ்"}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setCartOpen(true)} aria-label={`${t.cart} (${cartCount})`}
            className="relative ml-0.5 shrink-0 rounded-full bg-[var(--champagne)] px-2.5 py-1.5 font-semibold text-[#131914] sm:ml-1 sm:px-3.5">
            🧺 {cartCount > 0 && <span className="ml-0.5">{cartCount}</span>}
          </button>
          <button type="button" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen}
            aria-label={menuOpen ? "Menu වහන්න" : "Menu අරින්න"}
            className="ml-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl leading-none text-[var(--green)] ring-1 ring-[var(--sage)] transition hover:bg-[var(--sage-tint)] sm:ml-1 sm:w-11">
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>
        {announcement && (
          /* Announcement phrase (නැවුම් මල් මිලදී ගැනීමටත්, අලෙවි කිරීමටත්
             ඔබේ විශ්වාසනීය ස්ථානය) in the Maname handwriting-style
             display font via .font-display, larger, bold and dark
             botanical letters on a light champagne strip so it is easy
             to read on a phone. English/Tamil announcements use their
             display fonts the same way. */
          <p className="font-display border-y border-[var(--champagne)] bg-[var(--champagne-tint)] px-4 py-2 text-center text-lg leading-[1.55] text-[var(--botanical)] sm:text-[22px]">{announcement}</p>
        )}
        {menuOpen && (
          <nav className="mx-auto grid max-w-6xl gap-1 px-4 pb-4 pt-1 text-base font-medium sm:grid-cols-2 lg:grid-cols-3" aria-label="Main">
            {[
              { href: "#top", label: t.home },
              { href: "#featured", label: t.freshFlowers },
              { href: "#quality", label: `⭐ ${t.qualityPrice}` },
              { href: "#bouquets", label: t.bouquets },
              { href: "#custom", label: t.customTitle },
              { href: "#growers", label: t.buy },
              { href: "#about", label: t.storyTitle },
              { href: "#all", label: `🔍 ${t.search}` },
              { href: "#contact", label: t.contact },
            ].map((item) => (
              <a key={item.href + item.label} href={item.href} onClick={() => setMenuOpen(false)}
                className="rounded-2xl px-4 py-3 ring-1 ring-[var(--border)] transition hover:bg-[var(--sage-tint)]">
                {item.label}
              </a>
            ))}
            <a href="#featured" onClick={() => { setMode("wholesale"); setMenuOpen(false); }}
              className="rounded-2xl px-4 py-3 ring-1 ring-[var(--border)] transition hover:bg-[var(--sage-tint)]">
              {t.wholesale}
            </a>
            {data?.isOwner && (
              <button type="button" onClick={() => { setMenuOpen(false); setView("admin"); }}
                className="rounded-2xl px-4 py-3 text-left ring-1 ring-[var(--champagne)] transition hover:bg-[var(--champagne-tint)]">
                ⚙️ {t.admin}
              </button>
            )}
          </nav>
        )}
      </header>

      {/* Hero — asymmetrical editorial composition, shopping first */}
      <section id="top" className="relative overflow-hidden bg-[var(--ivory)]">
        {/* Real flower photo decoration on both sides: strong at the
            top, fading as the visitor scrolls down (HomeFlowerDecor). */}
        <HomeFlowerDecor />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-10 sm:px-6 lg:grid-cols-12 lg:gap-6 lg:pb-20 lg:pt-16">
          <div className="lg:col-span-7 lg:pr-8">
            <Wordmark size="lg" light={false} />
            <h1 className="font-display mt-7 max-w-2xl text-4xl leading-[1.25] text-[var(--botanical)] sm:text-5xl lg:text-[3.6rem]">
              {lang === "si"
                ? "නැවුම් මල්වල සුන්දර ලෝකයට සාදරයෙන් පිළිගනිමු"
                : heroTitle || t.featured}
            </h1>
            <p className="brand-flowers mt-4 text-3xl text-[var(--rose-ink)] sm:text-4xl">
              Fresh Flowers. Natural Beauty. Trusted Service.
            </p>
            <p className="font-desc mt-5 max-w-xl text-lg text-[var(--dim)]">{t.heroSub}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href="#featured"
                className="rounded-full bg-[var(--botanical)] px-7 py-3.5 text-lg font-bold text-[#F7F5EF] shadow-[0_16px_36px_rgba(36,70,56,0.28)] transition hover:brightness-125">
                {t.seeFlowers} ↓
              </a>
              <a href={waLink(lang === "en" ? "Hello S.A.R Flowers Shop, I would like to order flowers." : "ආයුබෝවන් S.A.R, මට මල් order කරන්න ඕනේ.")}
                target="_blank" rel="noreferrer"
                className="rounded-full bg-white px-7 py-3.5 text-lg font-bold text-[var(--botanical)] ring-1 ring-[var(--sage)] transition hover:bg-[var(--sage-tint)]">
                💬 {t.orderWhatsApp}
              </a>
            </div>
            <div className="mt-7 flex flex-wrap gap-2 text-base font-semibold">
              <a href="#featured" className="rounded-full bg-[var(--sage-tint)] px-4 py-2 text-[var(--botanical)] ring-1 ring-[var(--sage)]">🌸 {t.sell}</a>
              <a href="#growers" className="rounded-full bg-[var(--rose-tint)] px-4 py-2 text-[var(--botanical)] ring-1 ring-[var(--rose)]">🌿 {t.sellFlowers}</a>
            </div>
            <p className="mt-8 text-base text-[var(--dim)]">
              📍 {address} · 📞 {s.phone1} / {s.phone2}
            </p>
          </div>
          <div className="relative mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none">
            <div aria-hidden className="absolute -right-8 -top-8 h-44 w-44 rounded-full bg-[var(--sage)] opacity-60" />
            <div aria-hidden className="absolute -left-4 top-10 h-[86%] w-[92%] rounded-b-[2.2rem] rounded-t-[999px] border-2 border-[var(--champagne)]" />
            <img src={HERO} alt={lang === "en" ? "Colourful fresh flowers in buckets at a flower shop" : "මල් සාප්පුවක පාට පාට නැවුම් මල්"}
              className="relative aspect-[4/5] w-full rounded-b-[2.2rem] rounded-t-[999px] object-cover shadow-[0_30px_70px_rgba(36,70,56,0.28)]" />
            <img src={STORY} alt={lang === "en" ? "A florist arranging a fresh bouquet" : "මල් කළඹක් හදන අයුරු"}
              className="absolute -bottom-8 -left-3 aspect-square w-36 -rotate-3 rounded-[1.6rem] object-cover shadow-[0_22px_48px_rgba(36,70,56,0.30)] ring-4 ring-[var(--ivory)] sm:-left-10 sm:w-44" loading="lazy" />
            <img src={HERO_BOUQUETS.bouquetLilyRose} alt="" aria-hidden
              className="absolute -right-2 bottom-10 aspect-square w-24 rotate-3 rounded-full object-cover object-[50%_36%] shadow-[0_18px_40px_rgba(22,56,42,0.28)] ring-4 ring-[var(--ivory)] sm:w-28" loading="lazy" />
          </div>
        </div>
      </section>

      {/* Buy / Sell — signature photographic panels, asymmetrical */}
      <section className="mx-auto grid max-w-6xl gap-5 px-4 pb-6 pt-4 sm:px-6 lg:grid-cols-12" aria-label={`${t.buyFlowers} / ${t.sellFlowers}`}>
        <a href="#featured" className="group relative mr-6 overflow-hidden rounded-[2.2rem] rounded-tl-[6rem] shadow-[0_24px_56px_rgba(36,70,56,0.22)] ring-1 ring-[var(--border)] sm:mr-0 lg:col-span-7">
          <img src={HERO} alt={t.buyFlowers} className="h-60 w-full object-cover transition duration-700 group-hover:scale-[1.03] sm:h-72 lg:h-80" />
          <span className="absolute inset-0 bg-gradient-to-t from-[#16382A]/92 via-[#16382A]/30 to-transparent" />
          <span className="absolute inset-x-0 bottom-0 p-5 text-[#F7F5EF] sm:p-7">
            <span className="brand-flowers block text-2xl sm:text-3xl">Buy Flowers</span>
            <span className="font-display block text-3xl leading-snug sm:text-4xl">{t.buyFlowers}</span>
            <span className="font-desc mt-1 block max-w-md text-base">{t.buySub}</span>
            <span className="mt-3 flex gap-2 text-sm font-bold">
              <span className="rounded-full bg-[#F7F5EF] px-3.5 py-1.5 text-[#16382A]">{t.retail}</span>
              <span className="rounded-full bg-[var(--champagne)] px-3.5 py-1.5 text-[#131914]">{t.wholesale}</span>
            </span>
          </span>
        </a>
        <a href="#growers" className="group relative ml-6 overflow-hidden rounded-[2.2rem] rounded-tr-[6rem] shadow-[0_24px_56px_rgba(36,70,56,0.20)] ring-1 ring-[var(--border)] sm:ml-0 lg:col-span-5 lg:mt-20">
          <img src={STORY} alt={t.sellFlowers} className="h-60 w-full object-cover transition duration-700 group-hover:scale-[1.03] sm:h-72 lg:h-64" />
          <span className="absolute inset-0 bg-gradient-to-t from-[#131914]/90 via-[#131914]/28 to-transparent" />
          <span className="absolute inset-x-0 bottom-0 p-5 text-[#F7F5EF] sm:p-7">
            <span className="brand-flowers block text-2xl sm:text-3xl">Sell Flowers</span>
            <span className="font-display block text-3xl leading-snug sm:text-4xl">{t.sellFlowers}</span>
            <span className="font-desc mt-1 block text-base">{t.sellSub}</span>
            <span className="mt-3 inline-block rounded-full bg-[var(--sage)] px-3.5 py-1.5 text-sm font-bold text-[#16382A]">🌿 {t.sellFlowers}</span>
          </span>
        </a>
        <a href="#quality" className="group relative mr-6 overflow-hidden rounded-[2.2rem] bg-[var(--rose-tint)] shadow-[0_20px_48px_rgba(36,70,56,0.14)] ring-1 ring-[var(--rose)] sm:mr-0 lg:col-span-9 lg:ml-24">
          <BotanicalSprig className="pointer-events-none absolute -right-2 top-0 h-full w-24 text-[var(--rose)] opacity-70" />
          <span className="relative flex items-center gap-5 p-6 text-[#131914] sm:p-7">
            <span className="brand-flowers text-5xl text-[var(--rose-ink)]" aria-hidden>Q</span>
            <span>
              <span className="brand-flowers block text-[26px] leading-tight text-[var(--botanical)]">Flower Quality &amp; Price</span>
              <span className="font-display block text-2xl leading-snug text-[var(--botanical)] sm:text-3xl">{t.qualityPrice}</span>
              <span className="mt-1 block font-semibold text-[var(--dim)]">Premium · Standard · Economy · Custom → {t.getPrice} ↓</span>
            </span>
          </span>
        </a>
      </section>

      {/* Marquee */}
      <div className="overflow-hidden bg-[var(--sage-tint)] py-3 text-[var(--botanical)] ring-1 ring-[var(--border)]" aria-hidden>
        <div className="marquee-track flex w-max gap-8 whitespace-nowrap font-display text-lg font-semibold">
          {[0, 1].map((k) => (
            <span key={k} className="flex gap-8">
              {products.map((p) => (
                <span key={`${k}-${p.id}`}>{productName(p, lang)} <span className="text-[var(--rose-ink)]">✿</span></span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4">
        {shop.isPending && <p className="py-20 text-center text-lg">{t.loading}</p>}
        {shop.isError && (
          <div className="py-20 text-center">
            <p className="text-lg">{t.loadFail}</p>
            <button type="button" onClick={() => shop.refetch()}
              className="mt-4 rounded-full bg-[var(--green)] px-6 py-3 font-semibold text-[#F7F5EF]">{t.retry}</button>
          </div>
        )}

        {/* Promotions */}
        {data && data.promotions.length > 0 && (
          <section aria-label={t.promo} className="mt-10 grid gap-4 sm:grid-cols-2">
            {data.promotions.map((promo) => (
              <Reveal key={promo.id}>
                <div className="rounded-[1.9rem] bg-[var(--rose-tint)] p-6 text-[var(--charcoal)] shadow-[0_18px_44px_rgba(36,70,56,0.12)] ring-1 ring-[var(--rose)]">
                  <p className="brand-flowers text-2xl text-[var(--rose-ink)]">🎉 {t.promo}</p>
                  <h3 className="font-display mt-1 text-2xl font-bold">
                    {lang === "en" ? promo.titleEn || promo.titleSi : lang === "ta" ? promo.titleTa || promo.titleSi : promo.titleSi}
                  </h3>
                  {(lang === "en" ? promo.bodyEn : lang === "ta" ? promo.bodyTa : promo.bodySi) && (
                    <p className="font-desc mt-1 text-base">{lang === "en" ? promo.bodyEn : lang === "ta" ? promo.bodyTa : promo.bodySi}</p>
                  )}
                </div>
              </Reveal>
            ))}
          </section>
        )}

        {/* Featured flowers */}
        {data && (
          <section id="featured" className="scroll-mt-28 pt-16">
            <Reveal>
              <div className="flex flex-wrap items-end justify-between gap-5">
                <div className="max-w-xl">
                  <p className="brand-flowers text-3xl text-[var(--rose-ink)]">{mode === "wholesale" ? "Wholesale" : "Retail"} · Fresh Flowers</p>
                  <h2 className="font-display mt-1 text-4xl leading-snug text-[var(--botanical)] dark:text-[var(--gold-soft)] sm:text-5xl">{t.featured}</h2>
                  <p className="font-desc mt-2 text-base text-[var(--dim)]">{t.sell} · {t.buy}</p>
                </div>
                <BotanicalSprig className="hidden h-28 w-16 text-[var(--sage)] sm:block" />
              </div>
            </Reveal>
            <div className={`mb-8 mt-7 flex ${mode === "wholesale" ? "justify-start" : "justify-center sm:justify-start"}`} role="group" aria-label={`${t.retail} / ${t.wholesale}`}>
              <div className={`flex rounded-full p-1.5 shadow ring-1 ${mode === "wholesale" ? "bg-[var(--botanical)] ring-[var(--botanical)]" : "bg-[var(--surface)] ring-[var(--border)]"}`}>
                {(["retail", "wholesale"] as const).map((m) => (
                  <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m}
                    className={`rounded-full px-6 py-2.5 text-lg font-bold transition ${mode === m
                      ? mode === "wholesale" ? "bg-[var(--champagne)] text-[#131914]" : "bg-[var(--green)] text-[#F7F5EF]"
                      : mode === "wholesale" ? "text-[#F7F5EF]" : "text-[var(--dim)]"}`}>
                    {m === "retail" ? `🛍 ${t.retail}` : `📦 ${t.wholesale}`}
                  </button>
                ))}
              </div>
            </div>
            {featured.length === 0 && <p className="py-10 text-center text-[var(--dim)]">{t.noFlowers}</p>}
            <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-12">
              {featured.map((p, i) => {
                const span = ["lg:col-span-7", "lg:col-span-5 lg:mt-20", "lg:col-span-4", "lg:col-span-4 lg:mt-12", "lg:col-span-4", "lg:col-span-6", "lg:col-span-6 lg:mt-12"][i % 7];
                const mobileOffset = i % 2 === 1 ? "ml-6 sm:ml-0" : "mr-6 sm:mr-0";
                return (
                  <Reveal key={p.id} delay={(i % 3) * 90} className={`${span} ${mobileOffset}`}>
                    <ProductCard p={p} lang={lang} onAdd={addToCart} big={i < 2} onView={markViewed} mode={mode} />
                  </Reveal>
                );
              })}
            </div>
          </section>
        )}

        {/* Story */}
        <section id="about" className="relative mt-24 scroll-mt-32 rounded-[2.4rem] bg-[var(--sage-tint)] px-5 py-10 ring-1 ring-[var(--border)] sm:px-8 lg:px-12">
          <BotanicalSprig className="pointer-events-none absolute right-6 top-6 h-32 w-20 text-[var(--sage)]" />
          <div className="relative grid items-center gap-8 lg:grid-cols-12">
            <div className="relative lg:col-span-6">
              <div aria-hidden className="absolute -left-3 top-8 h-[88%] w-[94%] rounded-b-[2rem] rounded-t-[999px] border-2 border-[var(--champagne)]" />
              <img src={STORY} alt={lang === "en" ? "A florist arranging a fresh bouquet" : "මල් කළඹක් හදන අයුරු"}
                className="relative aspect-[4/5] max-h-[34rem] w-full rounded-b-[2rem] rounded-t-[999px] object-cover shadow-[0_28px_64px_rgba(36,70,56,0.24)] sm:aspect-[5/4] lg:aspect-[4/5]" loading="lazy" />
            </div>
            <Reveal className="relative rounded-[2rem] bg-[var(--ivory)] p-7 shadow-[0_24px_56px_rgba(36,70,56,0.16)] ring-1 ring-[var(--border)] sm:p-10 lg:col-span-6 lg:-ml-24 lg:mt-24">
              <p className="brand-flowers text-3xl text-[var(--rose-ink)]">Our Story</p>
              <h2 className="font-display mt-1 text-3xl leading-snug text-[var(--botanical)] sm:text-4xl">
                {lang === "en" ? s.storyHeadlineEn : lang === "ta" ? s.storyHeadlineTa : s.storyHeadlineSi}
              </h2>
              <p className="mt-2 font-semibold text-[var(--dim)]">{t.storyTitle}</p>
              <p className="font-desc mt-4 text-lg text-[var(--charcoal)]">{t.storyBody}</p>
              <p className="font-desc mt-5 rounded-2xl bg-[var(--rose-tint)] px-4 py-3 text-base ring-1 ring-[var(--rose)]">💐 {t.bouquetNote}</p>
            </Reveal>
          </div>
        </section>


        {/* Bouquets by occasion */}
        {data && data.bouquets.length > 0 && (
          <section id="bouquets" className="mt-24 scroll-mt-32 rounded-[2.4rem] bg-[var(--rose-tint)] px-5 py-12 ring-1 ring-[var(--rose)] sm:px-8">
            <Reveal>
              <div className="mx-auto max-w-2xl text-center">
                <p className="brand-flowers text-3xl text-[var(--rose-ink)]">Bouquets</p>
                <h2 className="font-display mt-1 text-4xl leading-snug text-[var(--botanical)] sm:text-5xl">{t.bouquets}</h2>
                <p className="font-display mt-3 text-2xl leading-snug text-[var(--rose-ink)]">
                  {lang === "en" ? s.bouquetHeadlineEn : lang === "ta" ? s.bouquetHeadlineTa : s.bouquetHeadlineSi}
                </p>
                <div className="flex justify-center"><BotanicalDivider /></div>
              </div>
            </Reveal>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.bouquets.map((b, i) => (
                <Reveal key={b.id} delay={(i % 3) * 80} className={i % 3 === 1 ? "lg:mt-12" : ""}>
                  <BouquetCard b={b} lang={lang} onAdd={(qty) => addLine({
                    key: `b-${b.id}`,
                    labelSi: b.nameSi, labelEn: b.nameEn, labelTa: b.nameTa,
                    img: b.imageUrl, price: b.priceLkr, qty,
                    orderItem: { productId: null, variantId: null, bouquetId: b.id, customLabel: "", qty },
                  })} />
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* Custom bouquet designer */}
        {data && (
          <CustomDesigner lang={lang} products={products} onAdd={(label, qty) => addLine({
            key: `custom-${Date.now()}`,
            labelSi: label, labelEn: label, labelTa: label,
            img: null, price: null, qty,
            orderItem: { productId: null, variantId: null, bouquetId: null, customLabel: label, qty },
          })} />
        )}

        {/* Recently viewed / related */}
        {data && recentIds.length > 0 && (
          <section className="pt-14">
            <Reveal><p className="brand-flowers text-3xl text-[var(--rose-ink)]">Recently Viewed</p><h2 className="font-display mt-1 text-3xl leading-snug text-[var(--botanical)] dark:text-[var(--gold-soft)]">{t.recentlyViewed}</h2></Reveal>
            <div className="no-scrollbar -mx-4 mt-5 flex gap-4 overflow-x-auto px-4 pb-2">
              {recentIds.map((id) => products.find((p) => p.id === id)).filter(Boolean).map((p) => p && (
                <div key={p.id} className="w-64 shrink-0">
                  <ProductCard p={p} lang={lang} onAdd={addToCart} onView={markViewed} mode={mode} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* All flowers */}
        {data && (
          <section id="all" className="scroll-mt-28 pt-16">
            <Reveal>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="brand-flowers text-3xl text-[var(--rose-ink)]">Fresh Flowers</p>
                  <h2 className="font-display mt-1 text-4xl leading-snug text-[var(--botanical)] dark:text-[var(--gold-soft)] sm:text-5xl">{t.allFlowers}</h2>
                </div>
                <BotanicalSprig className="hidden h-24 w-14 text-[var(--sage)] sm:block" />
              </div>
            </Reveal>
            <div className="mt-7 flex max-w-3xl flex-wrap items-center gap-3">
              <input aria-label={t.search} placeholder={t.search} value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-12 min-w-56 flex-1 rounded-full bg-[var(--surface)] px-5 shadow ring-1 ring-[var(--border)] outline-none focus:ring-2 focus:ring-[var(--gold)]" />
              <select aria-label={t.sortBy} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}
                className="h-12 rounded-full bg-[var(--surface)] px-4 font-medium shadow ring-1 ring-[var(--border)]">
                <option value="default">{t.sortBy}: {t.sortDefault}</option>
                <option value="name">{t.sortName}</option>
                <option value="price">{t.sortPrice}</option>
              </select>
              <label className="flex cursor-pointer items-center gap-2 rounded-full bg-[var(--surface)] px-4 py-3 font-medium shadow ring-1 ring-[var(--border)]">
                <input type="checkbox" checked={onlyIn} onChange={(e) => setOnlyIn(e.target.checked)} className="h-5 w-5 accent-[#16382A]" />
                {t.onlyInStock}
              </label>
            </div>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:[&>*:nth-child(3n+2)]:mt-12">
              {[...filteredRest].sort((a, b) => sort === "name" ? productName(a, lang).localeCompare(productName(b, lang)) : sort === "price" ? (a.priceLkr ?? Infinity) - (b.priceLkr ?? Infinity) : 0).map((p, i) => (
                <Reveal key={p.id} delay={(i % 3) * 70}>
                  <ProductCard p={p} lang={lang} onAdd={addToCart} onView={markViewed} mode={mode} />
                </Reveal>
              ))}
            </div>
            {filteredRest.length === 0 && <p className="py-10 text-center text-[var(--dim)]">{t.noFlowers}</p>}
          </section>
        )}

        {/* Quotation */}
        <section className="relative pt-20 lg:pl-32">
          <BotanicalSprig className="absolute left-0 top-16 hidden h-40 w-24 text-[var(--rose)] lg:block" />
          <BotanicalDivider />
          <blockquote className="font-editorial max-w-3xl px-2 text-3xl font-semibold leading-relaxed text-[var(--botanical)] dark:text-[var(--gold-soft)] sm:text-4xl">
            “{lang === "en" ? s.quoteEn : lang === "ta" ? s.quoteTa : s.quoteSi}”
          </blockquote>
          <BotanicalDivider />
        </section>

        <QualityWizard lang={lang} products={products} grades={data?.grades ?? []} mode={mode} />

        {/* Growers / buying */}
        <GrowerSection lang={lang} products={products} onDone={() => queryClient.invalidateQueries({ queryKey: ["shop"] })} />

        {/* Gallery */}
        {data && data.gallery.length > 0 && (
          <section className="pt-16">
            <Reveal>
              <p className="brand-flowers text-3xl text-[var(--rose-ink)]">Gallery</p>
              <h2 className="font-display mt-1 text-4xl leading-snug text-[var(--botanical)] dark:text-[var(--gold-soft)]">{t.gallery}</h2>
            </Reveal>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {data.gallery.map((g, i) => (
                <figure key={g.id} className={`overflow-hidden rounded-[1.6rem] shadow ring-1 ring-[var(--border)] ${i === 0 ? "col-span-2 row-span-2" : ""} ${i === 3 ? "lg:mt-10" : ""}`}>
                  <img src={g.url} alt={g.caption || t.gallery} className={`${i === 0 ? "aspect-square sm:aspect-[4/3]" : "aspect-square"} w-full object-cover`} loading="lazy" />
                  {g.caption && <figcaption className="font-desc bg-[var(--surface)] px-3 py-2 text-base">{g.caption}</figcaption>}
                </figure>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Contact / footer */}
      <footer id="contact" className="relative mt-24 scroll-mt-28 overflow-hidden bg-[var(--botanical)] pb-safe text-[#F7F5EF]">
        <BotanicalSprig className="pointer-events-none absolute -right-4 top-0 h-64 w-36 text-[var(--sage)] opacity-40" />
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-3">
          <div>
            <Wordmark size="lg" />
            <p className="mt-3 text-[#F7F5EF]">{t.sell} · {t.buy}</p>
          </div>
          <div>
            <h3 className="font-display text-2xl leading-snug text-[var(--gold-soft)]">{t.contact}</h3>
            <p className="mt-3">📍 {address}</p>
            <p className="mt-2">📞 <a className="underline decoration-[var(--gold)] underline-offset-4" href={`tel:+94${(s.phone1 || "").replace(/\D/g, "").replace(/^0/, "")}`}>{s.phone1}</a></p>
            <p className="mt-1">📞 <a className="underline decoration-[var(--gold)] underline-offset-4" href={`tel:+94${(s.phone2 || "").replace(/\D/g, "").replace(/^0/, "")}`}>{s.phone2}</a></p>
            {hours && <p className="mt-2">🕐 {t.hours}: {hours}</p>}
            <p className="mt-2">🗺 <a className="underline decoration-[var(--gold)] underline-offset-4" target="_blank" rel="noreferrer"
              href="https://www.google.com/maps/search/?api=1&query=S.A.R+Flowers+Shop+No.13+Erabadda+Road+Keppetipola">{t.maps}</a></p>
          </div>
          <div className="flex flex-col items-start gap-3">
            <a href={waLink(lang === "en" ? "Hello S.A.R Flowers Shop!" : "ආයුබෝවන් S.A.R!")} target="_blank" rel="noreferrer"
              className="rounded-full bg-[#25d366] px-6 py-3 font-bold text-[#07351a]">💬 WhatsApp</a>
            {data?.isOwner && (
              <button type="button" onClick={() => setView("admin")}
                className="rounded-full bg-white/10 px-6 py-3 font-semibold ring-1 ring-white/30 hover:bg-white/20">
                ⚙️ {t.admin}
              </button>
            )}
          </div>
        </div>
        <p className="border-t border-white/10 px-4 py-4 text-center text-sm text-[#F7F5EF]/90">
          S.A.R Flowers Shop · {address}
        </p>
      </footer>

      {/* Floating buttons */}
      <div className="fixed bottom-safe-offset-4 right-4 z-40 flex flex-col gap-2">
        {cartCount > 0 && (
          <button type="button" onClick={() => setCartOpen(true)} aria-label={`${t.cart} (${cartCount})`}
            className="rounded-full bg-[var(--gold)] px-5 py-3.5 font-bold text-[#131914] shadow-2xl">
            🧺 {t.cart} · {cartCount}
          </button>
        )}
        <a href={waLink(lang === "en" ? "Hello S.A.R Flowers Shop!" : "ආයුබෝවන් S.A.R!")} target="_blank" rel="noreferrer"
          aria-label="WhatsApp"
          className="flex h-14 w-14 items-center justify-center self-end rounded-full bg-[#25d366] text-2xl shadow-2xl">
          💬
        </a>
      </div>

      {cartOpen && (
        <CartDrawer lang={lang} cart={cart} setCart={setCart} onClose={() => setCartOpen(false)} />
      )}
    </div>
  );
}

function QualityWizard({ lang, products, grades, mode }: {
  lang: Lang; products: Product[]; grades: Grade[]; mode: "retail" | "wholesale";
}) {
  const t = T[lang];
  const [productId, setProductId] = useState(0);
  const [variantId, setVariantId] = useState(0);
  const [gradeId, setGradeId] = useState(0);
  const [qty, setQty] = useState(50);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ ref: string; whatsappUrl: string } | null>(null);
  const product = products.find((p) => p.id === productId) ?? products[0];
  const grade = grades.find((g) => g.id === gradeId) ?? grades[0];
  const variant = product?.variants.find((v) => v.id === variantId) ?? product?.variants[0];
  const unitPrice = grade
    ? (mode === "wholesale" ? grade.wholesalePriceLkr : grade.retailPriceLkr)
      ?? (mode === "wholesale" ? product?.wholesalePriceLkr : product?.priceLkr) ?? null
    : null;
  const gradeName = grade ? (lang === "en" ? grade.nameEn : lang === "ta" ? grade.nameTa : grade.nameSi) : "";
  const send = useMutation({
    mutationFn: async () => {
      const label = `${product ? productName(product, lang) : ""}${variant ? ` — ${variantName(variant, lang)}` : ""} · ${t.quality}: ${gradeName} · ${mode === "wholesale" ? t.wholesale : t.retail}`;
      const r = await api.placeOrder({
        kind: "quote", customerName: name.trim(), customerPhone: phone.trim(),
        address: "", note: label,
        items: [{ productId: product?.id ?? null, variantId: variant?.id ?? null, bouquetId: null, customLabel: label, qty }],
      });
      if (photo) {
        try {
          const { fileToBase64 } = await import("./api");
          const f = await fileToBase64(photo);
          await api.uploadSupplierPhoto({ ref: r.ref, dataBase64: f.dataBase64, mimeType: f.mimeType });
        } catch { /* optional */ }
      }
      return r;
    },
    onSuccess: (r) => setDone(r),
    onError: () => setError(t.loadFail),
  });
  const inputCls = "h-12 w-full rounded-xl bg-[var(--surface)] px-4 ring-1 ring-[var(--border)] outline-none focus:ring-2 focus:ring-[var(--gold)]";
  if (products.length === 0 || grades.length === 0) return null;
  return (
    <section id="quality" className="relative mt-24 scroll-mt-32 overflow-hidden rounded-[2.4rem] bg-white shadow-[0_24px_56px_rgba(36,70,56,0.12)] ring-1 ring-[var(--border)] dark:bg-[var(--surface)]">
      <div className="p-6 sm:p-10">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="brand-flowers text-3xl text-[var(--rose-ink)]">Flower Quality &amp; Price</p>
              <h2 className="font-display mt-1 text-3xl leading-snug text-[var(--botanical)] dark:text-[var(--gold-soft)] sm:text-4xl">⭐ {t.qualityPrice}</h2>
            </div>
            <BotanicalSprig className="hidden h-24 w-14 text-[var(--sage)] sm:block" />
          </div>
        </Reveal>
        <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {grades.map((g) => (
            <button key={g.id} type="button" onClick={() => setGradeId(g.id)} aria-pressed={grade?.id === g.id}
              className={`overflow-hidden rounded-[1.6rem] bg-[var(--ivory)] text-left ring-2 transition dark:bg-[var(--sage-tint)] ${grade?.id === g.id ? "ring-[var(--champagne)]" : "ring-[var(--border)]"}`}>
              {(g.imageUrl || (product && imgOf(product.imageUrl, product.imageKey)))
                ? <img src={g.imageUrl ?? (product ? imgOf(product.imageUrl, product.imageKey) ?? undefined : undefined)} alt={`${lang === "en" ? g.nameEn : g.nameSi} — ${t.samplePhoto}`} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                : <span className="flex aspect-[4/3] items-center justify-center bg-[var(--sage-tint)] text-5xl" aria-hidden>🌸</span>}
              <span className="block p-4">
                <span className="font-display block text-xl leading-snug text-[var(--botanical)] dark:text-[var(--gold-soft)]">{lang === "en" ? g.nameEn : lang === "ta" ? g.nameTa : g.nameSi}</span>
                <span className="font-desc mt-1 block text-base text-[var(--dim)]">{lang === "en" ? g.descEn : lang === "ta" ? g.descTa : g.descSi}</span>
                <span className="mt-2 block font-semibold">
                  {(mode === "wholesale" ? g.wholesalePriceLkr : g.retailPriceLkr) != null
                    ? `${fmtLkr((mode === "wholesale" ? g.wholesalePriceLkr : g.retailPriceLkr) as number)}`
                    : t.priceNotSet}
                </span>
                <span className="mt-1 block text-xs text-[var(--dim)]">{t.samplePhoto}</span>
              </span>
            </button>
          ))}
        </div>
        {done ? (
          <div className="mt-6 rounded-[1.6rem] bg-[var(--sage-tint)] p-6 text-center">
            <p className="text-4xl" aria-hidden>✅</p>
            <p className="font-display mt-2 text-2xl font-bold">{t.orderSaved}</p>
            <p className="mt-1 text-[var(--dim)]">{t.orderRef}: {done.ref}</p>
            <a href={done.whatsappUrl} target="_blank" rel="noreferrer"
              className="mt-4 inline-block rounded-full bg-[#25d366] px-6 py-3 font-bold text-[#07351a]">💬 {t.openWhatsApp}</a>
          </div>
        ) : (
          <form className="mt-6 grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || phone.replace(/\D/g, "").length < 9) { setError(t.fillNamePhone); return; }
            setError("");
            send.mutate();
          }}>
            <label className="text-sm font-medium">{t.flowers}
              <select aria-label={t.chooseFlower} value={product?.id ?? 0}
                onChange={(e) => { setProductId(Number(e.target.value)); setVariantId(0); }} className={inputCls}>
                {products.map((p) => <option key={p.id} value={p.id}>{productName(p, lang)}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium">{t.colours}
              <select aria-label={t.colours} value={variant?.id ?? 0}
                onChange={(e) => setVariantId(Number(e.target.value))} className={inputCls}>
                {(product?.variants ?? []).map((v) => <option key={v.id} value={v.id}>{variantName(v, lang)}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium">{t.qty}
              <input {...FIELDS.placeOrder.items.qty} aria-label={t.qty} inputMode="numeric" value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1))}
                className={inputCls} />
            </label>
            <div className="flex items-end rounded-xl bg-[var(--bg)] px-4 py-3 text-lg font-bold" aria-live="polite">
              {unitPrice != null
                ? `${t.total}: ${fmtLkr(unitPrice * qty)} (${fmtLkr(unitPrice)} × ${qty})`
                : t.priceNotSet}
            </div>
            <input {...FIELDS.placeOrder.customerName} aria-label={t.yourName} placeholder={t.yourName} value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
            <input {...FIELDS.placeOrder.customerPhone} aria-label={t.phone} placeholder={t.phone} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
            <label className="text-sm font-medium sm:col-span-2">{t.photo}
              <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={t.photo}
                onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} className="w-full py-2" />
            </label>
            {error && <p role="alert" className="font-medium text-[var(--rose-ink)] sm:col-span-2">{error}</p>}
            <button type="submit" disabled={send.isPending}
              className="rounded-full bg-[var(--botanical)] py-3.5 text-lg font-bold text-[#F7F5EF] transition hover:brightness-125 disabled:opacity-50 sm:col-span-2">
              {send.isPending ? t.sending : `⭐ ${t.quoteSend}`}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

function GrowerSection({ lang, products, onDone }: { lang: Lang; products: Product[]; onDone: () => void }) {
  const t = T[lang];
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [productId, setProductId] = useState<number>(0);
  const [qty, setQty] = useState(100);
  const [note, setNote] = useState("");
  const [location, setLocation] = useState("");
  const [unit, setUnit] = useState("");
  const [expectedPrice, setExpectedPrice] = useState("");
  const [harvestDate, setHarvestDate] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ ref: string; whatsappUrl: string } | null>(null);

  const send = useMutation({
    mutationFn: async () => {
      const extra = [
        unit.trim() && `${t.unit}: ${unit.trim()}`,
        expectedPrice.trim() && `${t.expectedPrice}: ${expectedPrice.trim()}`,
        harvestDate && `${t.harvestDate}: ${harvestDate}`,
        note.trim(),
      ].filter(Boolean).join(" · ");
      const r = await api.placeOrder({
        kind: "supply", customerName: name.trim(), customerPhone: phone.trim(),
        address: location.trim(), note: extra,
        items: [{ productId: productId || (products[0]?.id ?? 0), variantId: null, bouquetId: null, customLabel: "", qty }],
      });
      if (photo) {
        try {
          const { fileToBase64 } = await import("./api");
          const f = await fileToBase64(photo);
          await api.uploadSupplierPhoto({ ref: r.ref, dataBase64: f.dataBase64, mimeType: f.mimeType });
        } catch { /* photo optional; inquiry already saved */ }
      }
      return r;
    },
    onSuccess: (r) => { setDone(r); onDone(); },
    onError: () => setError(t.loadFail),
  });

  const inputCls = "h-12 w-full rounded-xl bg-[var(--surface)] px-4 ring-1 ring-[var(--border)] outline-none focus:ring-2 focus:ring-[var(--gold)]";
  return (
    <section id="growers" className="relative mt-24 scroll-mt-28 overflow-hidden rounded-[2.4rem] bg-[var(--sage-tint)] shadow-[0_24px_56px_rgba(36,70,56,0.12)] ring-1 ring-[var(--sage)]">
      <div className="grid gap-6 p-6 sm:p-10 md:grid-cols-2">
        <Reveal>
          <img src={STORY} alt={lang === "en" ? "Fresh flowers being arranged" : "නැවුම් මල් සකසන අයුරු"}
            className="mb-6 aspect-[16/10] w-full rounded-b-[1.8rem] rounded-t-[999px] object-cover shadow-[0_20px_48px_rgba(36,70,56,0.20)]" loading="lazy" />
          <p className="brand-flowers text-3xl text-[var(--rose-ink)]">Sell Flowers</p>
          <h2 className="font-display mt-1 text-3xl leading-snug text-[var(--botanical)] dark:text-[var(--gold-soft)] sm:text-4xl">{t.growerTitle}</h2>
          <p className="font-desc mt-3 text-lg">{t.growerBody}</p>
          <p className="mt-3 font-semibold text-[var(--green)] dark:text-[var(--gold-soft)]">{t.buy} — S.A.R</p>
        </Reveal>
        {done ? (
          <div className="rounded-2xl bg-[var(--surface)] p-6 text-center shadow">
            <p className="text-4xl" aria-hidden>✅</p>
            <p className="font-display mt-2 text-2xl font-bold">{t.orderSaved}</p>
            <p className="mt-1 text-[var(--dim)]">{t.orderRef}: {done.ref}</p>
            <a href={done.whatsappUrl} target="_blank" rel="noreferrer"
              className="mt-4 inline-block rounded-full bg-[#25d366] px-6 py-3 font-bold text-[#07351a]">💬 {t.openWhatsApp}</a>
          </div>
        ) : (
          <form className="grid gap-3" onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || phone.replace(/\D/g, "").length < 9) { setError(t.fillNamePhone); return; }
            setError("");
            send.mutate();
          }}>
            <input {...FIELDS.placeOrder.customerName} aria-label={t.yourName} placeholder={t.yourName} value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
            <input {...FIELDS.placeOrder.customerPhone} aria-label={t.phone} placeholder={t.phone} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
            <div className="flex gap-3">
              <select aria-label={t.chooseFlower} value={productId || products[0]?.id || 0}
                onChange={(e) => setProductId(Number(e.target.value))} className={`${inputCls} flex-1`}>
                {products.map((p) => <option key={p.id} value={p.id}>{productName(p, lang)}</option>)}
              </select>
              <input {...FIELDS.placeOrder.items.qty} aria-label={t.qty} inputMode="numeric" value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1))}
                className={`${inputCls} w-28 text-center`} />
            </div>
            <input {...FIELDS.placeOrder.address} aria-label={t.location} placeholder={t.location} value={location} onChange={(e) => setLocation(e.target.value)} className={inputCls} />
            <div className="flex gap-3">
              <input aria-label={t.unit} placeholder={`${t.unit} (මලක්/මිටියක්)`} value={unit} onChange={(e) => setUnit(e.target.value)} className={`${inputCls} flex-1`} />
              <input aria-label={t.expectedPrice} placeholder={t.expectedPrice} value={expectedPrice} onChange={(e) => setExpectedPrice(e.target.value)} className={`${inputCls} flex-1`} />
            </div>
            <label className="text-sm font-medium">{t.harvestDate}
              <input type="date" aria-label={t.harvestDate} value={harvestDate} onChange={(e) => setHarvestDate(e.target.value)} className={inputCls} />
            </label>
            <label className="text-sm font-medium">{t.photo}
              <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={t.photo}
                onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} className="w-full py-2" />
            </label>
              <input {...FIELDS.placeOrder.note} aria-label={t.note} placeholder={t.note} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} />
            {error && <p role="alert" className="font-medium text-[var(--rose-ink)]">{error}</p>}
            <button type="submit" disabled={send.isPending || products.length === 0}
              className="rounded-full bg-[var(--botanical)] py-4 text-lg font-bold text-[#F7F5EF] transition hover:brightness-125 disabled:opacity-50">
              {send.isPending ? t.sending : `🌿 ${t.growerSend}`}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

function CartDrawer({ lang, cart, setCart, onClose }: {
  lang: Lang; cart: CartLine[];
  setCart: (c: CartLine[]) => void; onClose: () => void;
}) {
  const t = T[lang];
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ ref: string; whatsappUrl: string } | null>(null);
  const queryClient = useQueryClient();

  const priced = cart.every((l) => l.price != null);
  const total = cart.reduce((sum, l) => sum + (l.price ?? 0) * l.qty, 0);

  const send = useMutation({
    mutationFn: () => api.placeOrder({
      kind: "order", customerName: name.trim(), customerPhone: phone.trim(),
      address: address.trim(), note: note.trim(),
      items: cart.map((l) => ({ ...l.orderItem, qty: l.qty })),
    }),
    onSuccess: (r) => { setDone(r); setCart([]); queryClient.invalidateQueries({ queryKey: ["shop"] }); },
    onError: () => setError(t.loadFail),
  });

  const inputCls = "h-12 w-full rounded-xl bg-[var(--bg)] px-4 ring-1 ring-[var(--border)] outline-none focus:ring-2 focus:ring-[var(--gold)]";
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center" role="dialog" aria-modal="true" aria-label={t.cart}>
      <div className="max-h-[92svh] w-full max-w-lg overflow-y-auto rounded-t-[2rem] bg-[var(--ivory)] p-5 pb-safe shadow-2xl ring-1 ring-[var(--border)] sm:rounded-[2rem] dark:bg-[var(--surface)]">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl leading-snug text-[var(--botanical)] dark:text-[var(--gold-soft)]">🧺 {t.cart}</h2>
          <button type="button" onClick={onClose} aria-label={t.close}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg)] text-lg ring-1 ring-[var(--border)]">✕</button>
        </div>

        {done ? (
          <div className="py-8 text-center">
            <p className="text-5xl" aria-hidden>🌸</p>
            <p className="font-display mt-3 text-3xl font-extrabold">{t.orderSaved}</p>
            <p className="mt-1 text-[var(--dim)]">{t.orderRef}: {done.ref}</p>
            <a href={done.whatsappUrl} target="_blank" rel="noreferrer"
              className="mt-5 inline-block rounded-full bg-[#25d366] px-7 py-3.5 text-lg font-bold text-[#07351a]">
              💬 {t.openWhatsApp}
            </a>
            <button type="button" onClick={onClose} className="mt-3 block w-full py-2 font-medium text-[var(--dim)]">{t.close}</button>
          </div>
        ) : cart.length === 0 ? (
          <p className="py-10 text-center text-[var(--dim)]">{t.emptyCart}</p>
        ) : (
          <>
            <ul className="mt-4 divide-y divide-[var(--border)]">
              {cart.map((l, i) => {
                const price = l.price;
                const img = l.img;
                return (
                  <li key={i} className="flex items-center gap-3 py-3">
                    {img
                      ? <img src={img} alt="" className="h-14 w-14 rounded-xl object-cover" />
                      : <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-[var(--sage)] text-xl" aria-hidden>✿</span>}
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{lineLabel(l, lang)}</p>
                      <p className="text-sm text-[var(--dim)]">
                        {price != null ? `${fmtLkr(price)} × ${l.qty} = ${fmtLkr(price * l.qty)}` : t.priceNotSet}
                      </p>
                    </div>
                    <div className="flex items-center rounded-full ring-1 ring-[var(--border)]">
                      <button type="button" aria-label={`${lineLabel(l, lang)} −`} className="h-9 w-9"
                        onClick={() => setCart(cart.map((x, j) => j === i ? { ...x, qty: Math.max(1, x.qty - 1) } : x))}>−</button>
                      <span className="w-10 text-center font-semibold">{l.qty}</span>
                      <button type="button" aria-label={`${lineLabel(l, lang)} +`} className="h-9 w-9"
                        onClick={() => setCart(cart.map((x, j) => j === i ? { ...x, qty: x.qty + 1 } : x))}>+</button>
                    </div>
                    <button type="button" aria-label={`${t.remove} ${lineLabel(l, lang)}`}
                      className="px-1 text-[var(--rose-ink)]"
                      onClick={() => setCart(cart.filter((_, j) => j !== i))}>🗑</button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-right text-lg font-bold">
              {priced ? `${t.total}: ${fmtLkr(total)}` : t.priceConfirm}
            </p>
            <form className="mt-4 grid gap-3" onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim() || phone.replace(/\D/g, "").length < 9) { setError(t.fillNamePhone); return; }
              setError("");
              send.mutate();
            }}>
              <input {...FIELDS.placeOrder.customerName} aria-label={t.yourName} placeholder={t.yourName} value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
              <input {...FIELDS.placeOrder.customerPhone} aria-label={t.phone} placeholder={t.phone} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
              <input {...FIELDS.placeOrder.address} aria-label={t.address} placeholder={t.address} value={address} onChange={(e) => setAddress(e.target.value)} className={inputCls} />
            <input {...FIELDS.placeOrder.note} aria-label={t.note} placeholder={t.note} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} />
              {error && <p role="alert" className="font-medium text-[var(--rose-ink)]">{error}</p>}
              <button type="submit" disabled={send.isPending}
                className="rounded-full bg-[#25d366] py-4 text-lg font-bold text-[#07351a] disabled:opacity-50">
                {send.isPending ? t.sending : `💬 ${t.sendOrder}`}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

function BouquetCard({ b, lang, onAdd }: { b: Bouquet; lang: Lang; onAdd: (qty: number) => void }) {
  const t = T[lang];
  const [qty, setQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const name = lang === "en" ? b.nameEn : lang === "ta" ? b.nameTa : b.nameSi;
  const occasion = lang === "en" ? b.occasionEn : lang === "ta" ? b.occasionTa : b.occasionSi;
  const desc = lang === "en" ? b.descEn : lang === "ta" ? b.descTa : b.descSi;
  const out = b.stockStatus === "out";
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[2rem] bg-white shadow-[0_18px_44px_rgba(36,70,56,0.12)] ring-1 ring-[var(--border)]">
      <div className="relative aspect-[4/5] overflow-hidden bg-[var(--rose-tint)] sm:aspect-[5/4] lg:aspect-[4/5]">
        {b.imageUrl ? (
          <img src={b.imageUrl} alt={name} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[var(--green)] dark:text-[var(--gold-soft)]">
            <span aria-hidden className="text-6xl">💐</span>
            <span className="px-4 text-center text-sm font-medium">{t.photoSoon}</span>
          </div>
        )}
        <div className="absolute left-3 top-3"><StockBadge status={b.stockStatus} lang={lang} /></div>
        {occasion && (
          <span className="absolute right-3 top-3 rounded-full bg-[var(--rose)] px-3 py-1 text-sm font-bold text-[#131914]">{occasion}</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="font-display text-2xl leading-snug text-[var(--botanical)]">{name}</h3>
        {desc && <p className="font-desc text-base text-[var(--dim)]">{desc}</p>}
        <div className="mt-auto pt-2">
          {b.priceLkr != null
            ? <p className="text-lg font-bold text-[var(--green)] dark:text-[var(--gold-soft)]">{fmtLkr(b.priceLkr)}</p>
            : <p className="text-sm font-semibold text-[var(--rose-ink)]">{t.priceNotSet} · {t.priceByShop}</p>}
          <div className="mt-2 flex items-center gap-2">
            <div className="flex items-center rounded-full ring-1 ring-[var(--border)]">
              <button type="button" aria-label={`${name} −`} className="h-10 w-10 text-lg" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
              <span className="w-10 text-center font-semibold" aria-label={`${name} ${t.qty}`}>{qty}</span>
              <button type="button" aria-label={`${name} +`} className="h-10 w-10 text-lg" onClick={() => setQty((q) => q + 1)}>+</button>
            </div>
            <button type="button" disabled={out}
              onClick={() => { onAdd(qty); setJustAdded(true); setTimeout(() => setJustAdded(false), 1600); }}
              className="h-11 flex-1 rounded-full bg-[var(--green)] font-semibold text-[#F7F5EF] transition hover:brightness-125 disabled:opacity-40">
              {out ? t.outStock : justAdded ? t.added : t.addToCart}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function CustomDesigner({ lang, products, onAdd }: {
  lang: Lang; products: Product[]; onAdd: (label: string, qty: number) => void;
}) {
  const t = T[lang];
  const [picks, setPicks] = useState<Record<number, { variantId: number | null; qty: number }>>({});
  const [wrap, setWrap] = useState(lang === "en" ? "Paper wrap" : lang === "ta" ? "காகிதச் சுற்று" : "කඩදාසි ඔතනය");
  const [card, setCard] = useState("");
  const [added, setAdded] = useState(false);
  const wraps = lang === "en"
    ? ["Paper wrap", "Net wrap", "Ribbon only", "Basket"]
    : lang === "ta"
      ? ["காகிதச் சுற்று", "வலைச் சுற்று", "ரிப்பன் மட்டும்", "கூடை"]
      : ["කඩදාසි ඔතනය", "දැල් ඔතනය", "රිබන් විතරක්", "කූඩය"];
  const chosen = products.filter((p) => picks[p.id]);
  const toggle = (p: Product) => setPicks((cur) => {
    const next = { ...cur };
    if (next[p.id]) delete next[p.id];
    else next[p.id] = { variantId: p.variants[0]?.id ?? null, qty: 10 };
    return next;
  });
  const buildLabel = () => {
    const parts = chosen.map((p) => {
      const pick = picks[p.id];
      const v = p.variants.find((x) => x.id === pick?.variantId);
      return `${p.nameSi}${v ? ` (${v.nameSi})` : ""} × ${pick?.qty ?? 0}`;
    });
    return `💐 Custom: ${parts.join(", ")} | ${wrap}${card.trim() ? ` | Card: ${card.trim()}` : ""}`;
  };
  const inputCls = "h-12 w-full rounded-xl bg-[var(--surface)] px-4 ring-1 ring-[var(--border)] outline-none focus:ring-2 focus:ring-[var(--gold)]";
  return (
    <section id="custom" className="relative mt-24 scroll-mt-32 overflow-hidden rounded-[2.4rem] bg-[var(--botanical)] text-[#F7F5EF] shadow-[0_28px_64px_rgba(36,70,56,0.28)]">
      <BotanicalSprig className="pointer-events-none absolute -right-4 top-0 h-64 w-36 text-[var(--sage)] opacity-50" />
      <div className="relative p-6 sm:p-10">
        <Reveal>
          <p className="brand-flowers text-3xl text-[var(--gold-soft)]">Custom Bouquet</p>
          <h2 className="font-display mt-1 text-3xl leading-snug text-[#F7F5EF] sm:text-4xl">💐 {t.customTitle}</h2>
          <p className="font-desc mt-2 text-lg text-[#F7F5EF]/90">{t.customBody}</p>
        </Reveal>
        <p className="mt-6 font-semibold">{t.pickFlowers}</p>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t.pickFlowers}>
          {products.map((p) => (
            <button key={p.id} type="button" onClick={() => toggle(p)} aria-pressed={!!picks[p.id]}
              className={`rounded-full px-4 py-2 font-medium ring-1 transition ${picks[p.id]
                ? "bg-[var(--gold)] font-bold text-[#131914] ring-[var(--gold)]"
                : "bg-white/10 ring-white/30 hover:bg-white/20"}`}>
              {picks[p.id] ? "✓ " : ""}{productName(p, lang)}
            </button>
          ))}
        </div>
        {chosen.length > 0 && (
          <div className="mt-5 grid gap-3">
            <p className="font-semibold">{t.selectedFlowers}</p>
            {chosen.map((p) => {
              const pick = picks[p.id];
              if (!pick) return null;
              return (
                <div key={p.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-white/10 p-3 ring-1 ring-white/20">
                  <span className="font-display min-w-28 text-lg font-bold">{productName(p, lang)}</span>
                  {p.variants.length > 0 && (
                    <div className="flex flex-wrap gap-1.5" role="group" aria-label={`${productName(p, lang)} ${t.colours}`}>
                      {p.variants.map((v) => (
                        <button key={v.id} type="button" aria-pressed={pick.variantId === v.id}
                          onClick={() => setPicks((cur) => ({ ...cur, [p.id]: { ...pick, variantId: v.id } }))}
                          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm ring-1 ${pick.variantId === v.id
                            ? "bg-[var(--gold)] font-bold text-[#131914] ring-[var(--gold)]"
                            : "bg-white/10 ring-white/30"}`}>
                          <span aria-hidden className="h-3.5 w-3.5 rounded-full ring-1 ring-black/20" style={{ background: v.colorHex }} />
                          {variantName(v, lang)}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="ml-auto flex items-center rounded-full bg-white/10 ring-1 ring-white/30">
                    <button type="button" aria-label={`${productName(p, lang)} −`} className="h-10 w-10 text-lg"
                      onClick={() => setPicks((cur) => ({ ...cur, [p.id]: { ...pick, qty: Math.max(1, pick.qty - 5) } }))}>−</button>
                    <span className="w-12 text-center font-bold">{pick.qty}</span>
                    <button type="button" aria-label={`${productName(p, lang)} +`} className="h-10 w-10 text-lg"
                      onClick={() => setPicks((cur) => ({ ...cur, [p.id]: { ...pick, qty: pick.qty + 5 } }))}>+</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-[#F7F5EF]">{t.wrapStyle}</span>
            <select aria-label={t.wrapStyle} value={wrap} onChange={(e) => setWrap(e.target.value)}
              className="h-12 w-full rounded-xl bg-[var(--surface)] px-4 text-[var(--text)] ring-1 ring-[var(--border)]">
              {wraps.map((w) => <option key={w} value={w}>{w}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-[#F7F5EF]">{t.cardMessage}</span>
            <input aria-label={t.cardMessage} placeholder={t.cardMessage} value={card}
              onChange={(e) => setCard(e.target.value)} className={`${inputCls} text-[var(--text)]`} />
          </label>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button type="button" disabled={chosen.length === 0}
            onClick={() => { onAdd(buildLabel(), 1); setAdded(true); setTimeout(() => setAdded(false), 1800); }}
            className="rounded-full bg-[var(--gold)] px-7 py-3.5 text-lg font-bold text-[#131914] disabled:opacity-40">
            {added ? t.added : `💐 ${t.addCustom}`}
          </button>
          <p className="font-medium text-[#F7F5EF]">{t.priceByShop}</p>
        </div>
      </div>
    </section>
  );
}
