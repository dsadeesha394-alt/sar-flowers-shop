import { defineAction, z, type ActionsModule, type Ctx } from "./runtime";
import { asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";
import { billingActions } from "./billing";
import { adminTokenField, lockActions, requireAdmin } from "./adminLock";

const WHATSAPP = "94719462424";

const variantOut = z.object({
  id: z.number(), productId: z.number(),
  nameSi: z.string(), nameEn: z.string(), nameTa: z.string(),
  colorHex: z.string(), priceLkr: z.number().nullable(), stock: z.number().nullable(),
  stockStatus: z.enum(["unknown", "in", "limited", "out"]),
  imageKey: z.string().nullable(), imageUrl: z.string().nullable(),
  active: z.boolean(), sortOrder: z.number(),
});
type VariantRow = typeof schema.productVariants.$inferSelect;
async function toVariant(ctx: Ctx, r: VariantRow): Promise<z.infer<typeof variantOut>> {
  return {
    id: r.id, productId: r.productId, nameSi: r.nameSi, nameEn: r.nameEn, nameTa: r.nameTa,
    colorHex: r.colorHex, priceLkr: r.priceLkr, stock: r.stock, stockStatus: r.stockStatus,
    imageKey: r.imageKey,
    imageUrl: r.imageBlobKey ? await ctx.blobs.getUrl(r.imageBlobKey) : null,
    active: r.active === 1, sortOrder: r.sortOrder,
  };
}
async function variantsFor(ctx: Ctx, productIds: number[], onlyActive: boolean) {
  const rows = await ctx.db<typeof schema>().select().from(schema.productVariants)
    .orderBy(asc(schema.productVariants.sortOrder), asc(schema.productVariants.id));
  const map = new Map<number, z.infer<typeof variantOut>[]>();
  for (const r of rows) {
    if (!productIds.includes(r.productId)) continue;
    if (onlyActive && r.active !== 1) continue;
    const list = map.get(r.productId) ?? [];
    list.push(await toVariant(ctx, r));
    map.set(r.productId, list);
  }
  return map;
}

const productOut = z.object({
  id: z.number(),
  slug: z.string(),
  nameSi: z.string(),
  nameEn: z.string(),
  nameTa: z.string(),
  captionSi: z.string(),
  captionEn: z.string(),
  captionTa: z.string(),
  descSi: z.string(),
  descEn: z.string(),
  descTa: z.string(),
  unitSi: z.string(),
  unitEn: z.string(),
  unitTa: z.string(),
  priceLkr: z.number().nullable(),
  grade: z.string(), stemLength: z.string(),
  wholesalePriceLkr: z.number().nullable(), wholesaleMinQty: z.number().nullable(),
  receivedDate: z.string(),
  stock: z.number().nullable(),
  stockStatus: z.enum(["unknown", "in", "limited", "out"]),
  imageKey: z.string().nullable(),
  imageUrl: z.string().nullable(),
  active: z.boolean(),
  featured: z.boolean(),
  sortOrder: z.number(),
  variants: z.array(variantOut),
});


type ProductRow = typeof schema.products.$inferSelect;

async function toProduct(ctx: Ctx, r: ProductRow, variants: z.infer<typeof variantOut>[] = []): Promise<z.infer<typeof productOut>> {
  return {
    id: r.id, slug: r.slug, nameSi: r.nameSi, nameEn: r.nameEn, nameTa: r.nameTa,
    captionSi: r.captionSi, captionEn: r.captionEn, captionTa: r.captionTa,
    descSi: r.descSi, descEn: r.descEn, descTa: r.descTa,
    unitSi: r.unitSi, unitEn: r.unitEn, unitTa: r.unitTa,
    priceLkr: r.priceLkr, grade: r.grade, stemLength: r.stemLength,
    wholesalePriceLkr: r.wholesalePriceLkr, wholesaleMinQty: r.wholesaleMinQty,
    receivedDate: r.receivedDate,
    stock: r.stock, stockStatus: r.stockStatus,
    imageKey: r.imageKey,
    imageUrl: r.imageBlobKey ? await ctx.blobs.getUrl(r.imageBlobKey) : null,
    active: r.active === 1, featured: r.featured === 1, sortOrder: r.sortOrder, variants,
  };
}


const gradeOut = z.object({
  id: z.number(), nameSi: z.string(), nameEn: z.string(), nameTa: z.string(),
  descSi: z.string(), descEn: z.string(), descTa: z.string(),
  retailPriceLkr: z.number().nullable(), wholesalePriceLkr: z.number().nullable(),
  minQty: z.number().nullable(), imageUrl: z.string().nullable(),
  active: z.boolean(), sortOrder: z.number(),
});
type GradeRow = typeof schema.qualityGrades.$inferSelect;
async function toGrade(ctx: Ctx, r: GradeRow): Promise<z.infer<typeof gradeOut>> {
  return {
    id: r.id, nameSi: r.nameSi, nameEn: r.nameEn, nameTa: r.nameTa,
    descSi: r.descSi, descEn: r.descEn, descTa: r.descTa,
    retailPriceLkr: r.retailPriceLkr, wholesalePriceLkr: r.wholesalePriceLkr,
    minQty: r.minQty, imageUrl: r.imageBlobKey ? await ctx.blobs.getUrl(r.imageBlobKey) : null,
    active: r.active === 1, sortOrder: r.sortOrder,
  };
}

const bouquetOut = z.object({
  id: z.number(), nameSi: z.string(), nameEn: z.string(), nameTa: z.string(),
  occasionSi: z.string(), occasionEn: z.string(), occasionTa: z.string(),
  descSi: z.string(), descEn: z.string(), descTa: z.string(),
  priceLkr: z.number().nullable(),
  stockStatus: z.enum(["unknown", "in", "limited", "out"]),
  imageUrl: z.string().nullable(), active: z.boolean(), sortOrder: z.number(),
});
type BouquetRow = typeof schema.bouquets.$inferSelect;
async function toBouquet(ctx: Ctx, r: BouquetRow): Promise<z.infer<typeof bouquetOut>> {
  return {
    id: r.id, nameSi: r.nameSi, nameEn: r.nameEn, nameTa: r.nameTa,
    occasionSi: r.occasionSi, occasionEn: r.occasionEn, occasionTa: r.occasionTa,
    descSi: r.descSi, descEn: r.descEn, descTa: r.descTa,
    priceLkr: r.priceLkr, stockStatus: r.stockStatus,
    imageUrl: r.imageBlobKey ? await ctx.blobs.getUrl(r.imageBlobKey) : null,
    active: r.active === 1, sortOrder: r.sortOrder,
  };
}
const SEED_BOUQUETS = [
  { nameSi: "මංගල මල් කළඹ", nameEn: "Wedding Bouquet", nameTa: "திருமணப் பூங்கொத்து",
    occasionSi: "මංගල්‍යය", occasionEn: "Wedding", occasionTa: "திருமணம்",
    descSi: "මනාලියට ගැළපෙන විදියට, ඔබ කැමති පාටවලින් හදලා දෙනවා.",
    descEn: "Made to match the bride, in colours you choose.",
    descTa: "மணமகளுக்கு ஏற்றவாறு, நீங்கள் விரும்பும் வண்ணங்களில்." },
  { nameSi: "උපන්දින මල් කළඹ", nameEn: "Birthday Bouquet", nameTa: "பிறந்தநாள் பூங்கொத்து",
    occasionSi: "උපන්දිනය", occasionEn: "Birthday", occasionTa: "பிறந்தநாள்",
    descSi: "පාට පාට මල්වලින් සතුට පිරුණු කළඹක්.",
    descEn: "A joyful bouquet full of colour.",
    descTa: "வண்ணங்கள் நிறைந்த மகிழ்ச்சியான பூங்கொத்து." },
  { nameSi: "ආදර මල් කළඹ", nameEn: "Love Bouquet", nameTa: "அன்புப் பூங்கொத்து",
    occasionSi: "ආදරය", occasionEn: "Love", occasionTa: "அன்பு",
    descSi: "රෝස මල් එක්ක හදවතේ හැඟීම කියන්න.",
    descEn: "Say it from the heart, with roses.",
    descTa: "ரோஜாக்களுடன் இதயத்தின் உணர்வைச் சொல்லுங்கள்." },
  { nameSi: "සුබපැතුම් මල් කළඹ", nameEn: "Congratulations Bouquet", nameTa: "வாழ்த்துப் பூங்கொத்து",
    occasionSi: "සුබපැතුම්", occasionEn: "Congratulations", occasionTa: "வாழ்த்துகள்",
    descSi: "ජයග්‍රහණයකට, අලුත් ආරම්භයකට සුබ පතන්න.",
    descEn: "For a victory or a brand-new beginning.",
    descTa: "வெற்றிக்கோ புதிய தொடக்கத்துக்கோ வாழ்த்த." },
  { nameSi: "සහනයේ මල් කළඹ", nameEn: "Sympathy Bouquet", nameTa: "அனுதாபப் பூங்கொத்து",
    occasionSi: "සහනය", occasionEn: "Sympathy", occasionTa: "அனுதாபம்",
    descSi: "සුදු සහ මෘදු පාට මල්වලින්, ගෞරවයෙන්.",
    descEn: "White and soft colours, with respect.",
    descTa: "வெள்ளை மற்றும் மென்மையான வண்ணங்களில்." },
];

const SEED = [
  { slug: "gerbera", nameSi: "ජර්බෙරා", nameEn: "Gerbera", nameTa: "ஜெர்பெரா", imageKey: "gerbera",
    captionSi: "සතුටේ වර්ණවත් බව", captionEn: "The colour of happiness", captionTa: "மகிழ்ச்சியின் வண்ணம்",
    descSi: "පාට පාටින් දිලිසෙන, ඕනෑම උත්සවයකට ගැළපෙන මලක්.", descEn: "Bright, cheerful blooms for any celebration.", descTa: "வண்ணமயமான, எந்த விழாவுக்கும் ஏற்ற பூ." },
  { slug: "rose", nameSi: "රෝස", nameEn: "Rose", nameTa: "ரோஜா", imageKey: "rose",
    captionSi: "ආදරයේ සුන්දරත්වය", captionEn: "The beauty of love", captionTa: "அன்பின் அழகு",
    descSi: "ආදරය කියන්න හොඳම මල. තෑග්ගකට, මංගල්‍යයකට නියමයි.", descEn: "The flower of love — perfect for gifts and weddings.", descTa: "அன்பைச் சொல்ல சிறந்த பூ." },
  { slug: "chrysanthemum", nameSi: "ක්‍රිසන්තමම්", nameEn: "Chrysanthemum", nameTa: "சாமந்தி", imageKey: "chrysanthemum",
    captionSi: "දිගුකල් පවතින නැවුම් බව", captionEn: "Freshness that lasts", captionTa: "நீடித்த புத்துணர்ச்சி",
    descSi: "බොහෝ කල් නැවුම්ව තියෙන, පිරුණු පෙති තියෙන ලස්සන මලක්.", descEn: "Full-petalled blooms that stay fresh for long.", descTa: "நீண்ட நாள் புதிதாக இருக்கும் பூ." },
  { slug: "daisy", nameSi: "ඩේසි", nameEn: "Daisy", nameTa: "டெய்சி", imageKey: "daisy",
    captionSi: "සරල සුන්දරත්වය", captionEn: "Simple beauty", captionTa: "எளிய அழகு",
    descSi: "සුදු පාට සරල ලස්සන. මල් කළඹකට නැවුම් බවක් ගේනවා.", descEn: "Simple white beauty that freshens any bouquet.", descTa: "வெள்ளை நிற எளிய அழகு." },
  { slug: "babys-breath", nameSi: "බේබිස් බ්‍රෙත්", nameEn: "Baby's Breath", nameTa: "பேபிஸ் பிரெத்", imageKey: "babysbreath",
    captionSi: "මෘදු බවේ සුන්දරත්වය", captionEn: "The beauty of softness", captionTa: "மென்மையின் அழகு",
    descSi: "මල් කළඹ පුරවන්න, මංගල සැරසිලිවලට අත්‍යවශ්‍ය පුංචි සුදු මල්.", descEn: "Tiny white clouds that fill bouquets and wedding decor.", descTa: "பூங்கொத்துகளை நிரப்பும் சிறு வெள்ளைப் பூக்கள்." },
  { slug: "super-daisy", nameSi: "සුපර් ඩේසි", nameEn: "Super Daisy", nameTa: "சூப்பர் டெய்சி", imageKey: "superdaisy",
    captionSi: "දුර සිටම දිලිසෙන වර්ණය", captionEn: "Colour that shines from afar", captionTa: "தூரத்திலிருந்தே ஒளிரும் வண்ணம்",
    descSi: "ලොකු පෙති, තද පාට. දුර ඉඳන්ම ඇහැට අහුවෙන මලක්.", descEn: "Big petals, bold colour — impossible to miss.", descTa: "பெரிய இதழ்கள், அடர்ந்த வண்ணம்." },
  { slug: "alstroemeria", nameSi: "ඇල්ස්ට්‍රොමේරියා", nameEn: "Alstroemeria", nameTa: "அல்ஸ்ட்ரோமெரியா", imageKey: "alstroemeria",
    captionSi: "පෙති මත ඇඳුණු රටා", captionEn: "Patterns painted on petals", captionTa: "இதழ்களில் வரையப்பட்ட வடிவங்கள்",
    descSi: "පෙති උඩ ලස්සන ඉරි රටා තියෙන, විශේෂ පෙනුමක් තියෙන මලක්.", descEn: "Striking striped petals with a truly special look.", descTa: "இதழ்களில் அழகான கோடுகள் கொண்ட பூ." },
];


const SEED_VARIANTS: Record<string, { nameSi: string; nameEn: string; nameTa: string; colorHex: string; imageKey: string }[]> = {
  rose: [
    { nameSi: "රතු", nameEn: "Red", nameTa: "சிவப்பு", colorHex: "#c0272d", imageKey: "rose" },
    { nameSi: "රෝස පාට", nameEn: "Pink", nameTa: "இளஞ்சிவப்பு", colorHex: "#e58bb1", imageKey: "rose-pink" },
    { nameSi: "සුදු", nameEn: "White", nameTa: "வெள்ளை", colorHex: "#f5f2ea", imageKey: "rose-white" },
    { nameSi: "කහ", nameEn: "Yellow", nameTa: "மஞ்சள்", colorHex: "#f2c230", imageKey: "rose-yellow" },
  ],
  gerbera: [
    { nameSi: "රෝස පාට", nameEn: "Pink", nameTa: "இளஞ்சிவப்பு", colorHex: "#e58bb1", imageKey: "gerbera-pink" },
    { nameSi: "තැඹිලි", nameEn: "Orange", nameTa: "ஆரஞ்சு", colorHex: "#ef7d1a", imageKey: "gerbera-orange" },
    { nameSi: "කහ", nameEn: "Yellow", nameTa: "மஞ்சள்", colorHex: "#f2c230", imageKey: "gerbera-yellow" },
    { nameSi: "රතු", nameEn: "Red", nameTa: "சிவப்பு", colorHex: "#c0272d", imageKey: "gerbera-red" },
  ],
  chrysanthemum: [
    { nameSi: "රෝස පාට", nameEn: "Pink", nameTa: "இளஞ்சிவப்பு", colorHex: "#d95f9e", imageKey: "chrysanthemum" },
    { nameSi: "සුදු", nameEn: "White", nameTa: "வெள்ளை", colorHex: "#f5f2ea", imageKey: "chrys-white" },
    { nameSi: "කහ", nameEn: "Yellow", nameTa: "மஞ்சள்", colorHex: "#f2c230", imageKey: "chrys-yellow" },
  ],
  daisy: [{ nameSi: "සුදු", nameEn: "White", nameTa: "வெள்ளை", colorHex: "#f5f2ea", imageKey: "daisy" }],
  "babys-breath": [{ nameSi: "සුදු", nameEn: "White", nameTa: "வெள்ளை", colorHex: "#f5f2ea", imageKey: "babysbreath" }],
  "super-daisy": [{ nameSi: "පාට මිශ්‍ර", nameEn: "Mixed colours", nameTa: "கலப்பு வண்ணங்கள்", colorHex: "#d95f9e", imageKey: "superdaisy" }],
  alstroemeria: [{ nameSi: "රෝස පාට", nameEn: "Pink", nameTa: "இளஞ்சிவப்பு", colorHex: "#e58bb1", imageKey: "alstroemeria" }],
};

const DEFAULT_SETTINGS: Record<string, string> = {
  announcementSi: "නැවුම් මල් මිලදී ගැනීමටත්, අලෙවි කිරීමටත් ඔබේ විශ්වාසනීය ස්ථානය",
  announcementEn: "Your Trusted Fresh Flower Buying & Selling Partner",
  announcementTa: "புதிய பூக்களை வாங்கவும் விற்கவும் உங்கள் நம்பிக்கையான இடம்",
  heroTitleSi: "නැවුම් මල්වල සුන්දර ලෝකයට සාදරයෙන් පිළිගනිමු",
  heroTitleEn: "Welcome to the Beautiful World of Fresh Flowers",
  heroTitleTa: "கெப்பெட்டிபொலவின் புதிய பூக்கள்",
  phone1: "071 413 8877",
  phone2: "072 350 1073",
  whatsapp: WHATSAPP,
  addressSi: "අංක 13, එරබද්ද පාර, කැප්පෙටිපොල",
  addressEn: "No. 13, Erabadda Road, Keppetipola",
  addressTa: "இல. 13, எரபத்த வீதி, கெப்பெட்டிபொல",
  welcomeSi: "නැවුම් මල් මිලදී ගැනීමටත්, අලෙවි කිරීමටත් ඔබේ විශ්වාසනීය ස්ථානය",
  welcomeEn: "Your Trusted Fresh Flower Buying & Selling Partner",
  welcomeTa: "புதிய பூக்களை வாங்கவும் விற்கவும் உங்கள் நம்பிக்கையான இடம்",
  bouquetHeadlineSi: "ඔබේ හැඟීම්වලට ගැළපෙන මල් කළඹක්",
  bouquetHeadlineEn: "A bouquet that matches your feelings",
  bouquetHeadlineTa: "உங்கள் உணர்வுகளுக்கு ஏற்ற பூங்கொத்து",
  storyHeadlineSi: "සෑම මලකම ලස්සන කතාවක් තිබේ",
  storyHeadlineEn: "Every flower has a beautiful story",
  storyHeadlineTa: "ஒவ்வொரு பூவுக்கும் ஒரு அழகான கதை உண்டு",
  quoteSi: "මලක සුන්දරත්වය පෙති අතර සැඟවුණු කතාවකි",
  quoteEn: "The beauty of a flower is a story hidden among its petals",
  quoteTa: "ஒரு பூவின் அழகு அதன் இதழ்களுக்கிடையே மறைந்த கதை",
  hoursSi: "",
  hoursEn: "",
  hoursTa: "",
};

async function loadSettings(ctx: Ctx): Promise<Record<string, string>> {
  const rows = await ctx.db<typeof schema>().select().from(schema.settings);
  const out = { ...DEFAULT_SETTINGS };
  for (const r of rows) out[r.key] = r.value;
  return out;
}

const okResponse = z.object({ ok: z.literal(true) });

export const Actions = {
  ...billingActions,
  ...lockActions,
  getShop: defineAction({
    description: "Loads the storefront: active flowers, active promotions, shop settings, gallery media, and whether the viewer is the owner.",
    request: z.object({}),
    response: z.object({
      products: z.array(productOut),
      promotions: z.array(z.object({
        id: z.number(), titleSi: z.string(), titleEn: z.string(), titleTa: z.string(),
        bodySi: z.string(), bodyEn: z.string(), bodyTa: z.string(),
      })),
      settings: z.record(z.string(), z.string()),
      gallery: z.array(z.object({ id: z.number(), url: z.string(), caption: z.string() })),
      bouquets: z.array(bouquetOut),
      grades: z.array(gradeOut),
      isOwner: z.boolean(),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.products)
        .where(eq(schema.products.active, 1))
        .orderBy(asc(schema.products.sortOrder), asc(schema.products.id));
      const promos = await db.select().from(schema.promotions)
        .where(eq(schema.promotions.active, 1)).orderBy(desc(schema.promotions.id));
      const mediaRows = await db.select().from(schema.media).orderBy(desc(schema.media.id));
      const gallery = await Promise.all(mediaRows.map(async (m) => ({
        id: m.id, url: await ctx.blobs.getUrl(m.blobKey), caption: m.caption,
      })));
      return {
        products: await Promise.all(rows.map(async (r) => toProduct(ctx, r, (await variantsFor(ctx, rows.map((x) => x.id), true)).get(r.id) ?? []))),
        promotions: promos.map((p) => ({
          id: p.id, titleSi: p.titleSi, titleEn: p.titleEn, titleTa: p.titleTa,
          bodySi: p.bodySi, bodyEn: p.bodyEn, bodyTa: p.bodyTa,
        })),
        settings: await loadSettings(ctx),
        gallery,
        bouquets: await Promise.all(
          (await db.select().from(schema.bouquets).where(eq(schema.bouquets.active, 1))
            .orderBy(asc(schema.bouquets.sortOrder), asc(schema.bouquets.id)))
            .map((b) => toBouquet(ctx, b))),
        grades: await Promise.all((await db.select().from(schema.qualityGrades)
          .where(eq(schema.qualityGrades.active, 1))
          .orderBy(asc(schema.qualityGrades.sortOrder), asc(schema.qualityGrades.id)))
          .map((g) => toGrade(ctx, g))),
        isOwner: ctx.viewer?.isOwner ?? false,
      };
    },
  }),

  seedShop: defineAction({
    description: "Seeds the seven real flower types once (prices and stock left unconfigured for the owner). Safe to run again; never overwrites owner edits.",
    request: z.object({}),
    response: z.object({ seeded: z.number() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const existing = await db.select().from(schema.products);
      const existingBouquets = await db.select().from(schema.bouquets);
      if (existingBouquets.length === 0) {
        for (const [i, b] of SEED_BOUQUETS.entries()) {
          await db.insert(schema.bouquets).values({ ...b, priceLkr: null, stockStatus: "unknown", sortOrder: i });
        }
      }
      const gradeCount = await db.select().from(schema.qualityGrades);
      if (gradeCount.length === 0) {
        const suggested = [
          { nameSi: "Premium — ඉහළම ගුණාත්මකභාවය", nameEn: "Premium", nameTa: "Premium — உயர்தரம்",
            descSi: "සාප්පුවෙන් තහවුරු කළ ඉහළම ගුණාත්මක මල්.", descEn: "Highest quality, confirmed by the shop.", descTa: "கடையால் உறுதிப்படுத்தப்பட்ட உயர்தரம்.", sortOrder: 0 },
          { nameSi: "Standard — සම්මත", nameEn: "Standard", nameTa: "Standard — நிலையான",
            descSi: "සාමාන්‍ය හොඳ ගුණාත්මකභාවය.", descEn: "Good everyday quality.", descTa: "நல்ல தரம்.", sortOrder: 1 },
          { nameSi: "Economy — අඩු මිල විකල්පය", nameEn: "Economy", nameTa: "Economy — குறைந்த விலை",
            descSi: "අඩු මිලට ගැළපෙන විකල්පය.", descEn: "A lower-price option.", descTa: "குறைந்த விலை விருப்பம்.", sortOrder: 2 },
          { nameSi: "Custom — ඔබේ අවශ්‍යතාවට", nameEn: "Custom", nameTa: "Custom — உங்கள் தேவைக்கு",
            descSi: "ඔබ කියන විදියට සාප්පුවෙන් තහවුරු කරලා.", descEn: "Confirmed by the shop to your needs.", descTa: "உங்கள் தேவைக்கு ஏற்ப.", sortOrder: 3 },
        ];
        for (const g of suggested) await db.insert(schema.qualityGrades).values(g);
      }
      if (existing.length > 0) {
        for (const row of existing) {
          if (!row.captionSi) {
            const seed = SEED.find((x) => x.slug === row.slug);
            if (seed) {
              await db.update(schema.products)
                .set({ captionSi: seed.captionSi, captionEn: seed.captionEn, captionTa: seed.captionTa })
                .where(eq(schema.products.id, row.id));
            }
          }
        }
        ctx.invalidateQueries();
        return { seeded: 0 };
      }
      let n = 0;
      for (const [i, s] of SEED.entries()) {
        const [row] = await db.insert(schema.products).values({
          ...s, priceLkr: null, stock: null, stockStatus: "unknown", featured: i < 7 ? 1 : 0, sortOrder: i,
        }).returning();
        if (row) {
          for (const [j, v] of (SEED_VARIANTS[s.slug] ?? []).entries()) {
            await db.insert(schema.productVariants).values({
              productId: row.id, ...v, priceLkr: null, stock: null, stockStatus: "unknown", sortOrder: j,
            });
          }
        }
        n++;
      }
      ctx.invalidateQueries();
      return { seeded: n };
    },
  }),

  placeOrder: defineAction({
    description: "Saves a customer flower order (or a grower's supply offer) and returns its reference plus a WhatsApp link to send it to the shop.",
    request: z.object({
      kind: z.enum(["order", "supply", "quote"]).default("order"),
      customerName: z.string().trim().min(1).max(120),
      customerPhone: z.string().trim().min(7).max(30),
      address: z.string().trim().max(300).default(""),
      note: z.string().trim().max(1000).default(""),
      items: z.array(z.object({
        productId: z.number().int().positive().nullable().default(null),
        variantId: z.number().int().positive().nullable().default(null),
        bouquetId: z.number().int().positive().nullable().default(null),
        customLabel: z.string().trim().max(300).default(""),
        qty: z.number().int().min(1).max(100000),
      })).min(1).max(50),
    }),
    response: z.object({
      ref: z.string(),
      totalLkr: z.number().nullable(),
      whatsappUrl: z.string(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const all = await db.select().from(schema.products);
      const byId = new Map(all.map((p) => [p.id, p]));
      const variantRows = await db.select().from(schema.productVariants);
      const varById = new Map(variantRows.map((v) => [v.id, v]));
      const lines: { nameSi: string; nameEn: string; variantSi: string; qty: number; priceLkr: number | null }[] = [];
      let total = 0;
      let allPriced = true;
      const bouquetRows = await db.select().from(schema.bouquets);
      const bouquetById = new Map(bouquetRows.map((b) => [b.id, b]));
      for (const item of args.items) {
        if (item.bouquetId || item.customLabel) {
          const b = item.bouquetId ? bouquetById.get(item.bouquetId) : undefined;
          const price = b ? b.priceLkr : null;
          lines.push({
            nameSi: b ? b.nameSi : item.customLabel, nameEn: b ? b.nameEn : "Custom bouquet",
            variantSi: "", qty: item.qty, priceLkr: price,
          });
          if (price == null) allPriced = false;
          else total += price * item.qty;
          continue;
        }
        const p = item.productId ? byId.get(item.productId) : undefined;
        if (!p) throw new Error("මලක් හමු වුණේ නැහැ. / A flower was not found.");
        const variant = item.variantId ? varById.get(item.variantId) : undefined;
        const price = variant?.priceLkr ?? p.priceLkr;
        lines.push({
          nameSi: p.nameSi, nameEn: p.nameEn,
          variantSi: variant ? variant.nameSi : "", qty: item.qty, priceLkr: price,
        });
        if (price == null) allPriced = false;
        else total += price * item.qty;
      }
      const ref = `SAR-${Date.now().toString(36).toUpperCase().slice(-6)}`;
      await db.insert(schema.orders).values({
        ref, kind: args.kind, customerName: args.customerName,
        customerPhone: args.customerPhone, address: args.address, note: args.note,
        itemsJson: JSON.stringify(lines), totalLkr: allPriced ? total : null, status: "new",
      });
      const settings = await loadSettings(ctx);
      const wa = (settings.whatsapp || WHATSAPP).replace(/\D/g, "");
      const head = args.kind === "supply"
        ? `🌸 S.A.R — මල් විකුණන්න (${ref})`
        : `🌸 S.A.R — මල් ඇණවුම (${ref})`;
      const body = [
        head,
        ...lines.map((l) => `• ${l.nameSi} (${l.nameEn}) × ${l.qty}${l.priceLkr != null ? ` — රු. ${(l.priceLkr * l.qty).toLocaleString("en-US")}` : ""}`),
        allPriced ? `එකතුව: රු. ${total.toLocaleString("en-US")}` : "මිල තහවුරු කරන්න.",
        `නම: ${args.customerName}`,
        `දුරකථනය: ${args.customerPhone}`,
        args.address ? `ලිපිනය: ${args.address}` : "",
        args.note ? `සටහන: ${args.note}` : "",
      ].filter(Boolean).join("\n");
      ctx.invalidateQueries();
      return {
        ref, totalLkr: allPriced ? total : null,
        whatsappUrl: `https://wa.me/${wa}?text=${encodeURIComponent(body)}`,
      };
    },
  }),

  adminData: defineAction({
    description: "Owner-only: all products (including hidden), orders, customers, promotions and settings for the admin dashboard.",
    request: z.object({ adminToken: adminTokenField }),
    response: z.object({
      products: z.array(productOut),
      orders: z.array(z.object({
        id: z.number(), ref: z.string(), kind: z.enum(["order", "supply", "quote"]),
        customerName: z.string(), customerPhone: z.string(), address: z.string(),
        note: z.string(), itemsJson: z.string(), totalLkr: z.number().nullable(),
        status: z.enum(["new", "confirmed", "done", "cancelled", "review", "negotiation", "accepted", "rejected", "completed", "prepared", "sent", "converted"]), createdAt: z.string(),
      })),
      customers: z.array(z.object({
        name: z.string(), phone: z.string(), orders: z.number(), lastAt: z.string(),
      })),
      promotions: z.array(z.object({
        id: z.number(), titleSi: z.string(), titleEn: z.string(), titleTa: z.string(),
        bodySi: z.string(), bodyEn: z.string(), bodyTa: z.string(), active: z.boolean(),
      })),
      settings: z.record(z.string(), z.string()),
      gallery: z.array(z.object({ id: z.number(), url: z.string(), caption: z.string() })),
      bouquets: z.array(bouquetOut),
      grades: z.array(gradeOut),
      batches: z.array(z.object({
        id: z.number(), batchRef: z.string(), productId: z.number(), productNameSi: z.string(),
        supplier: z.string(), qty: z.number(), unit: z.string(),
        purchasePriceLkr: z.number().nullable(), receivedDate: z.string(), grade: z.string(),
      })),
      movements: z.array(z.object({
        id: z.number(), productId: z.number(), productNameSi: z.string(),
        delta: z.number(), reason: z.string(), createdAt: z.string(),
      })),
    }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.products)
        .orderBy(asc(schema.products.sortOrder), asc(schema.products.id));
      const orderRows = await db.select().from(schema.orders).orderBy(desc(schema.orders.id)).limit(300);
      const custMap = new Map<string, { name: string; phone: string; orders: number; lastAt: string }>();
      for (const o of orderRows) {
        const key = o.customerPhone.replace(/\D/g, "");
        const cur = custMap.get(key);
        if (cur) cur.orders++;
        else custMap.set(key, { name: o.customerName, phone: o.customerPhone, orders: 1, lastAt: o.createdAt.toISOString() });
      }
      const promos = await db.select().from(schema.promotions).orderBy(desc(schema.promotions.id));
      const mediaRows = await db.select().from(schema.media).orderBy(desc(schema.media.id));
      return {
        products: await Promise.all(rows.map(async (r) => toProduct(ctx, r, (await variantsFor(ctx, rows.map((x) => x.id), false)).get(r.id) ?? []))),
        orders: orderRows.map((o) => ({
          id: o.id, ref: o.ref, kind: o.kind, customerName: o.customerName,
          customerPhone: o.customerPhone, address: o.address, note: o.note,
          itemsJson: o.itemsJson, totalLkr: o.totalLkr, status: o.status,
          createdAt: o.createdAt.toISOString(),
        })),
        customers: [...custMap.values()],
        promotions: promos.map((p) => ({
          id: p.id, titleSi: p.titleSi, titleEn: p.titleEn, titleTa: p.titleTa,
          bodySi: p.bodySi, bodyEn: p.bodyEn, bodyTa: p.bodyTa, active: p.active === 1,
        })),
        settings: await loadSettings(ctx),
        gallery: await Promise.all(mediaRows.map(async (m) => ({
          id: m.id, url: await ctx.blobs.getUrl(m.blobKey), caption: m.caption,
        }))),
        bouquets: await Promise.all(
          (await db.select().from(schema.bouquets)
            .orderBy(asc(schema.bouquets.sortOrder), asc(schema.bouquets.id)))
            .map((b) => toBouquet(ctx, b))),
        grades: await Promise.all((await db.select().from(schema.qualityGrades)
          .orderBy(asc(schema.qualityGrades.sortOrder), asc(schema.qualityGrades.id)))
          .map((g) => toGrade(ctx, g))),
        batches: (await db.select().from(schema.stockBatches)
          .orderBy(desc(schema.stockBatches.id)).limit(200)).map((b) => ({
            id: b.id, batchRef: b.batchRef, productId: b.productId,
            productNameSi: rows.find((r) => r.id === b.productId)?.nameSi ?? `#${b.productId}`,
            supplier: b.supplier, qty: b.qty, unit: b.unit,
            purchasePriceLkr: b.purchasePriceLkr, receivedDate: b.receivedDate, grade: b.grade,
          })),
        movements: (await db.select().from(schema.stockMovements)
          .orderBy(desc(schema.stockMovements.id)).limit(200)).map((m) => ({
            id: m.id, productId: m.productId,
            productNameSi: rows.find((r) => r.id === m.productId)?.nameSi ?? `#${m.productId}`,
            delta: m.delta, reason: m.reason, createdAt: m.createdAt.toISOString(),
          })),
      };
    },
  }),

  addBatch: defineAction({
    description: "Owner-only: records a purchased flower batch from a supplier and adds its quantity to stock.",
    request: z.object({
      adminToken: adminTokenField,
      productId: z.number().int().positive(),
      supplier: z.string().trim().max(200).default(""),
      qty: z.number().int().min(1).max(1000000),
      unit: z.string().trim().max(60).default(""),
      purchasePriceLkr: z.number().int().min(0).max(10000000).nullable().default(null),
      receivedDate: z.string().trim().max(30).default(""),
      grade: z.string().trim().max(80).default(""),
    }),
    response: z.object({ batchRef: z.string() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      const [row] = await db.select().from(schema.products).where(eq(schema.products.id, args.productId));
      if (!row) throw new Error("මල හමු වුණේ නැහැ.");
      const batchRef = `B-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      await db.insert(schema.stockBatches).values({ batchRef, ...args });
      await db.update(schema.products).set({
        stock: (row.stock ?? 0) + args.qty,
        stockStatus: row.stockStatus === "out" || row.stockStatus === "unknown" ? "in" : row.stockStatus,
        receivedDate: args.receivedDate || row.receivedDate,
        grade: args.grade || row.grade,
        updatedAt: new Date(),
      }).where(eq(schema.products.id, args.productId));
      await db.insert(schema.stockMovements)
        .values({ productId: args.productId, delta: args.qty, reason: `Batch ${batchRef}${args.supplier ? ` · ${args.supplier}` : ""}` });
      ctx.invalidateQueries();
      return { batchRef };
    },
  }),

  adjustStock: defineAction({
    description: "Owner-only: adjusts a flower's available quantity (stock in/out) and records the movement in history.",
    request: z.object({
      adminToken: adminTokenField,
      productId: z.number().int().positive(),
      delta: z.number().int().min(-1000000).max(1000000),
      reason: z.string().trim().max(300).default(""),
    }),
    response: z.object({ stock: z.number() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      if (args.delta === 0) throw new Error("ප්‍රමාණය 0 වෙන්න බැහැ.");
      const db = ctx.db<typeof schema>();
      const [row] = await db.select().from(schema.products).where(eq(schema.products.id, args.productId));
      if (!row) throw new Error("මල හමු වුණේ නැහැ.");
      const next = Math.max(0, (row.stock ?? 0) + args.delta);
      await db.update(schema.products)
        .set({ stock: next, stockStatus: next === 0 ? "out" : row.stockStatus === "out" ? "in" : row.stockStatus, updatedAt: new Date() })
        .where(eq(schema.products.id, args.productId));
      await db.insert(schema.stockMovements)
        .values({ productId: args.productId, delta: args.delta, reason: args.reason });
      ctx.invalidateQueries();
      return { stock: next };
    },
  }),

  uploadSupplierPhoto: defineAction({
    description: "Saves a grower's flower photo with their supply inquiry reference for admin review.",
    request: z.object({
      ref: z.string().trim().min(3).max(40),
      dataBase64: z.string().min(10).max(8000000),
      mimeType: z.string().max(60),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      if (!["image/jpeg", "image/png", "image/webp"].includes(args.mimeType)) {
        throw new Error("JPG / PNG / WEBP ඡායාරූපයක් දාන්න.");
      }
      const bytes = Uint8Array.from(atob(args.dataBase64), (c) => c.charCodeAt(0));
      const key = `supplier/${args.ref}-${Date.now()}`;
      await ctx.blobs.put(key, bytes, { contentType: args.mimeType });
      await ctx.db<typeof schema>().insert(schema.media)
        .values({ blobKey: key, caption: `Supplier ${args.ref}` });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveGrade: defineAction({
    description: "Owner-only: creates or updates a flower quality grade with optional retail/wholesale prices.",
    request: z.object({
      adminToken: adminTokenField,
      id: z.number().int().positive().nullable().default(null),
      nameSi: z.string().trim().min(1).max(200),
      nameEn: z.string().trim().max(200).default(""),
      nameTa: z.string().trim().max(200).default(""),
      descSi: z.string().trim().max(600).default(""),
      descEn: z.string().trim().max(600).default(""),
      descTa: z.string().trim().max(600).default(""),
      retailPriceLkr: z.number().int().min(0).max(10000000).nullable().default(null),
      wholesalePriceLkr: z.number().int().min(0).max(10000000).nullable().default(null),
      minQty: z.number().int().min(1).max(1000000).nullable().default(null),
      active: z.boolean().default(true),
      sortOrder: z.number().int().min(0).max(999).default(0),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      const values = {
        nameSi: args.nameSi, nameEn: args.nameEn || args.nameSi, nameTa: args.nameTa || args.nameSi,
        descSi: args.descSi, descEn: args.descEn, descTa: args.descTa,
        retailPriceLkr: args.retailPriceLkr, wholesalePriceLkr: args.wholesalePriceLkr,
        minQty: args.minQty, active: args.active ? 1 : 0, sortOrder: args.sortOrder,
        updatedAt: new Date(),
      };
      if (args.id) {
        await db.update(schema.qualityGrades).set(values).where(eq(schema.qualityGrades.id, args.id));
        ctx.invalidateQueries();
        return { id: args.id };
      }
      const [row] = await db.insert(schema.qualityGrades).values(values).returning();
      if (!row) throw new Error("Save failed");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  deleteGrade: defineAction({
    description: "Owner-only: deletes a quality grade.",
    request: z.object({ adminToken: adminTokenField, id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireAdmin(ctx, args.adminToken);
      await ctx.db<typeof schema>().delete(schema.qualityGrades)
        .where(eq(schema.qualityGrades.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setGradePhoto: defineAction({
    description: "Owner-only: uploads an illustrative sample photo for a quality grade.",
    request: z.object({
      adminToken: adminTokenField,
      id: z.number().int().positive(),
      dataBase64: z.string().min(10).max(8000000),
      mimeType: z.string().max(60),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireAdmin(ctx, args.adminToken);
      if (!["image/jpeg", "image/png", "image/webp"].includes(args.mimeType)) {
        throw new Error("JPG / PNG / WEBP ඡායාරූපයක් දාන්න.");
      }
      const bytes = Uint8Array.from(atob(args.dataBase64), (c) => c.charCodeAt(0));
      const key = `grades/${args.id}-${Date.now()}`;
      await ctx.blobs.put(key, bytes, { contentType: args.mimeType });
      await ctx.db<typeof schema>().update(schema.qualityGrades)
        .set({ imageBlobKey: key, updatedAt: new Date() })
        .where(eq(schema.qualityGrades.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveProduct: defineAction({
    description: "Owner-only: creates or updates a flower/product (names, description, unit, price, stock quantity, stock status, visibility, order).",
    request: z.object({
      adminToken: adminTokenField,
      id: z.number().int().positive().nullable().default(null),
      nameSi: z.string().trim().min(1).max(120),
      nameEn: z.string().trim().max(120).default(""),
      nameTa: z.string().trim().max(120).default(""),
      captionSi: z.string().trim().max(200).default(""),
      captionEn: z.string().trim().max(200).default(""),
      captionTa: z.string().trim().max(200).default(""),
      descSi: z.string().trim().max(500).default(""),
      descEn: z.string().trim().max(500).default(""),
      descTa: z.string().trim().max(500).default(""),
      unitSi: z.string().trim().max(60).default("මලක්"),
      unitEn: z.string().trim().max(60).default("per flower"),
      unitTa: z.string().trim().max(60).default("ஒரு பூ"),
      priceLkr: z.number().int().min(0).max(10000000).nullable().default(null),
      grade: z.string().trim().max(80).default(""),
      stemLength: z.string().trim().max(80).default(""),
      wholesalePriceLkr: z.number().int().min(0).max(10000000).nullable().default(null),
      wholesaleMinQty: z.number().int().min(1).max(1000000).nullable().default(null),
      receivedDate: z.string().trim().max(30).default(""),
      stock: z.number().int().min(0).max(1000000).nullable().default(null),
      stockStatus: z.enum(["unknown", "in", "limited", "out"]).default("unknown"),
      active: z.boolean().default(true),
      featured: z.boolean().default(false),
      sortOrder: z.number().int().min(0).max(999).default(0),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      const values = {
        nameSi: args.nameSi, nameEn: args.nameEn || args.nameSi, nameTa: args.nameTa || args.nameSi,
        captionSi: args.captionSi, captionEn: args.captionEn, captionTa: args.captionTa,
        descSi: args.descSi, descEn: args.descEn, descTa: args.descTa,
        unitSi: args.unitSi, unitEn: args.unitEn, unitTa: args.unitTa,
        priceLkr: args.priceLkr, grade: args.grade, stemLength: args.stemLength,
        wholesalePriceLkr: args.wholesalePriceLkr, wholesaleMinQty: args.wholesaleMinQty,
        receivedDate: args.receivedDate,
        stock: args.stock, stockStatus: args.stockStatus,
        active: args.active ? 1 : 0, featured: args.featured ? 1 : 0, sortOrder: args.sortOrder, updatedAt: new Date(),
      };
      if (args.id) {
        await db.update(schema.products).set(values).where(eq(schema.products.id, args.id));
        ctx.invalidateQueries();
        return { id: args.id };
      }
      const slug = `flower-${Date.now().toString(36)}`;
      const [row] = await db.insert(schema.products).values({ slug, ...values }).returning();
      if (!row) throw new Error("Save failed");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  deleteProduct: defineAction({
    description: "Owner-only: permanently deletes a flower/product.",
    request: z.object({ adminToken: adminTokenField, id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      const [row] = await db.select().from(schema.products).where(eq(schema.products.id, args.id));
      await db.delete(schema.productVariants).where(eq(schema.productVariants.productId, args.id));
      await db.delete(schema.products).where(eq(schema.products.id, args.id));
      if (row?.imageBlobKey) await ctx.blobs.delete(row.imageBlobKey).catch(() => {});
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setProductPhoto: defineAction({
    description: "Owner-only: uploads a photo for a flower/product (base64 image).",
    request: z.object({
      adminToken: adminTokenField,
      id: z.number().int().positive(),
      dataBase64: z.string().min(10).max(8000000),
      mimeType: z.string().max(60),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireAdmin(ctx, args.adminToken);
      if (!["image/jpeg", "image/png", "image/webp"].includes(args.mimeType)) {
        throw new Error("JPG / PNG / WEBP ඡායාරූපයක් දාන්න.");
      }
      const bytes = Uint8Array.from(atob(args.dataBase64), (c) => c.charCodeAt(0));
      const key = `products/${args.id}-${Date.now()}`;
      await ctx.blobs.put(key, bytes, { contentType: args.mimeType });
      const db = ctx.db<typeof schema>();
      const [old] = await db.select().from(schema.products).where(eq(schema.products.id, args.id));
      await db.update(schema.products)
        .set({ imageBlobKey: key, updatedAt: new Date() })
        .where(eq(schema.products.id, args.id));
      if (old?.imageBlobKey) await ctx.blobs.delete(old.imageBlobKey).catch(() => {});
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveVariant: defineAction({
    description: "Owner-only: creates or updates a colour variety of a flower (name, colour, price, stock, stock status).",
    request: z.object({
      adminToken: adminTokenField,
      id: z.number().int().positive().nullable().default(null),
      productId: z.number().int().positive(),
      nameSi: z.string().trim().min(1).max(120),
      nameEn: z.string().trim().max(120).default(""),
      nameTa: z.string().trim().max(120).default(""),
      colorHex: z.string().trim().max(20).default("#c9a227"),
      priceLkr: z.number().int().min(0).max(10000000).nullable().default(null),
      stock: z.number().int().min(0).max(1000000).nullable().default(null),
      stockStatus: z.enum(["unknown", "in", "limited", "out"]).default("unknown"),
      active: z.boolean().default(true),
      sortOrder: z.number().int().min(0).max(999).default(0),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      const values = {
        productId: args.productId, nameSi: args.nameSi,
        nameEn: args.nameEn || args.nameSi, nameTa: args.nameTa || args.nameSi,
        colorHex: args.colorHex, priceLkr: args.priceLkr, stock: args.stock,
        stockStatus: args.stockStatus, active: args.active ? 1 : 0,
        sortOrder: args.sortOrder, updatedAt: new Date(),
      };
      if (args.id) {
        await db.update(schema.productVariants).set(values).where(eq(schema.productVariants.id, args.id));
        ctx.invalidateQueries();
        return { id: args.id };
      }
      const [row] = await db.insert(schema.productVariants).values(values).returning();
      if (!row) throw new Error("Save failed");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  deleteVariant: defineAction({
    description: "Owner-only: deletes a colour variety.",
    request: z.object({ adminToken: adminTokenField, id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      const [row] = await db.select().from(schema.productVariants).where(eq(schema.productVariants.id, args.id));
      await db.delete(schema.productVariants).where(eq(schema.productVariants.id, args.id));
      if (row?.imageBlobKey) await ctx.blobs.delete(row.imageBlobKey).catch(() => {});
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setVariantPhoto: defineAction({
    description: "Owner-only: uploads an exact-colour photo for a variety (base64 image).",
    request: z.object({
      adminToken: adminTokenField,
      id: z.number().int().positive(),
      dataBase64: z.string().min(10).max(8000000),
      mimeType: z.string().max(60),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireAdmin(ctx, args.adminToken);
      if (!["image/jpeg", "image/png", "image/webp"].includes(args.mimeType)) {
        throw new Error("JPG / PNG / WEBP ඡායාරූපයක් දාන්න.");
      }
      const bytes = Uint8Array.from(atob(args.dataBase64), (c) => c.charCodeAt(0));
      const key = `variants/${args.id}-${Date.now()}`;
      await ctx.blobs.put(key, bytes, { contentType: args.mimeType });
      const db = ctx.db<typeof schema>();
      const [old] = await db.select().from(schema.productVariants).where(eq(schema.productVariants.id, args.id));
      await db.update(schema.productVariants)
        .set({ imageBlobKey: key, updatedAt: new Date() })
        .where(eq(schema.productVariants.id, args.id));
      if (old?.imageBlobKey) await ctx.blobs.delete(old.imageBlobKey).catch(() => {});
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveBouquet: defineAction({
    description: "Owner-only: creates or updates a bouquet by occasion (names, occasion, description, price, stock status).",
    request: z.object({
      adminToken: adminTokenField,
      id: z.number().int().positive().nullable().default(null),
      nameSi: z.string().trim().min(1).max(160),
      nameEn: z.string().trim().max(160).default(""),
      nameTa: z.string().trim().max(160).default(""),
      occasionSi: z.string().trim().max(120).default(""),
      occasionEn: z.string().trim().max(120).default(""),
      occasionTa: z.string().trim().max(120).default(""),
      descSi: z.string().trim().max(600).default(""),
      descEn: z.string().trim().max(600).default(""),
      descTa: z.string().trim().max(600).default(""),
      priceLkr: z.number().int().min(0).max(10000000).nullable().default(null),
      stockStatus: z.enum(["unknown", "in", "limited", "out"]).default("unknown"),
      active: z.boolean().default(true),
      sortOrder: z.number().int().min(0).max(999).default(0),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      const values = {
        nameSi: args.nameSi, nameEn: args.nameEn || args.nameSi, nameTa: args.nameTa || args.nameSi,
        occasionSi: args.occasionSi, occasionEn: args.occasionEn, occasionTa: args.occasionTa,
        descSi: args.descSi, descEn: args.descEn, descTa: args.descTa,
        priceLkr: args.priceLkr, stockStatus: args.stockStatus,
        active: args.active ? 1 : 0, sortOrder: args.sortOrder, updatedAt: new Date(),
      };
      if (args.id) {
        await db.update(schema.bouquets).set(values).where(eq(schema.bouquets.id, args.id));
        ctx.invalidateQueries();
        return { id: args.id };
      }
      const [row] = await db.insert(schema.bouquets).values(values).returning();
      if (!row) throw new Error("Save failed");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  deleteBouquet: defineAction({
    description: "Owner-only: deletes a bouquet.",
    request: z.object({ adminToken: adminTokenField, id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      const [row] = await db.select().from(schema.bouquets).where(eq(schema.bouquets.id, args.id));
      await db.delete(schema.bouquets).where(eq(schema.bouquets.id, args.id));
      if (row?.imageBlobKey) await ctx.blobs.delete(row.imageBlobKey).catch(() => {});
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setBouquetPhoto: defineAction({
    description: "Owner-only: uploads a photo for a bouquet (base64 image).",
    request: z.object({
      adminToken: adminTokenField,
      id: z.number().int().positive(),
      dataBase64: z.string().min(10).max(8000000),
      mimeType: z.string().max(60),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireAdmin(ctx, args.adminToken);
      if (!["image/jpeg", "image/png", "image/webp"].includes(args.mimeType)) {
        throw new Error("JPG / PNG / WEBP ඡායාරූපයක් දාන්න.");
      }
      const bytes = Uint8Array.from(atob(args.dataBase64), (c) => c.charCodeAt(0));
      const key = `bouquets/${args.id}-${Date.now()}`;
      await ctx.blobs.put(key, bytes, { contentType: args.mimeType });
      const db = ctx.db<typeof schema>();
      const [old] = await db.select().from(schema.bouquets).where(eq(schema.bouquets.id, args.id));
      await db.update(schema.bouquets).set({ imageBlobKey: key, updatedAt: new Date() })
        .where(eq(schema.bouquets.id, args.id));
      if (old?.imageBlobKey) await ctx.blobs.delete(old.imageBlobKey).catch(() => {});
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setOrderStatus: defineAction({
    description: "Owner-only: updates an order's status (new / confirmed / done / cancelled).",
    request: z.object({
      adminToken: adminTokenField,
      id: z.number().int().positive(),
      status: z.enum(["new", "confirmed", "done", "cancelled", "review", "negotiation", "accepted", "rejected", "completed", "prepared", "sent", "converted"]),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireAdmin(ctx, args.adminToken);
      await ctx.db<typeof schema>().update(schema.orders)
        .set({ status: args.status, updatedAt: new Date() })
        .where(eq(schema.orders.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  savePromotion: defineAction({
    description: "Owner-only: creates or updates a promotion banner shown on the storefront.",
    request: z.object({
      adminToken: adminTokenField,
      id: z.number().int().positive().nullable().default(null),
      titleSi: z.string().trim().min(1).max(200),
      titleEn: z.string().trim().max(200).default(""),
      titleTa: z.string().trim().max(200).default(""),
      bodySi: z.string().trim().max(600).default(""),
      bodyEn: z.string().trim().max(600).default(""),
      bodyTa: z.string().trim().max(600).default(""),
      active: z.boolean().default(true),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      const values = {
        titleSi: args.titleSi, titleEn: args.titleEn, titleTa: args.titleTa,
        bodySi: args.bodySi, bodyEn: args.bodyEn, bodyTa: args.bodyTa,
        active: args.active ? 1 : 0,
      };
      if (args.id) {
        await db.update(schema.promotions).set(values).where(eq(schema.promotions.id, args.id));
        ctx.invalidateQueries();
        return { id: args.id };
      }
      const [row] = await db.insert(schema.promotions).values(values).returning();
      if (!row) throw new Error("Save failed");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  deletePromotion: defineAction({
    description: "Owner-only: deletes a promotion.",
    request: z.object({ adminToken: adminTokenField, id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireAdmin(ctx, args.adminToken);
      await ctx.db<typeof schema>().delete(schema.promotions)
        .where(eq(schema.promotions.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveSettings: defineAction({
    description: "Owner-only: saves shop customization (announcement, hero title, phones, WhatsApp, address, hours).",
    request: z.object({ adminToken: adminTokenField, values: z.record(z.string().max(60), z.string().max(500)) }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      for (const [key, value] of Object.entries(args.values)) {
        if (!(key in DEFAULT_SETTINGS)) continue;
        await db.insert(schema.settings).values({ key, value })
          .onConflictDoUpdate({ target: schema.settings.key, set: { value } });
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  addGalleryPhoto: defineAction({
    description: "Owner-only: adds a photo to the shop gallery (base64 image with optional caption).",
    request: z.object({
      adminToken: adminTokenField,
      dataBase64: z.string().min(10).max(8000000),
      mimeType: z.string().max(60),
      caption: z.string().trim().max(200).default(""),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      if (!["image/jpeg", "image/png", "image/webp"].includes(args.mimeType)) {
        throw new Error("JPG / PNG / WEBP ඡායාරූපයක් දාන්න.");
      }
      const bytes = Uint8Array.from(atob(args.dataBase64), (c) => c.charCodeAt(0));
      const key = `gallery/${Date.now()}`;
      await ctx.blobs.put(key, bytes, { contentType: args.mimeType });
      const [row] = await ctx.db<typeof schema>().insert(schema.media)
        .values({ blobKey: key, caption: args.caption }).returning();
      if (!row) throw new Error("Save failed");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  deleteGalleryPhoto: defineAction({
    description: "Owner-only: deletes a gallery photo.",
    request: z.object({ adminToken: adminTokenField, id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      const [row] = await db.select().from(schema.media).where(eq(schema.media.id, args.id));
      await db.delete(schema.media).where(eq(schema.media.id, args.id));
      if (row) await ctx.blobs.delete(row.blobKey).catch(() => {});
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
