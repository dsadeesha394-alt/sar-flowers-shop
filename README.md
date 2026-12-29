# S.A.R Flowers Shop

Fresh flower buying & selling website for S.A.R Flowers Shop,
No. 13, Erabadda Road, Keppetipola, Sri Lanka.
Sinhala / English / Tamil storefront, WhatsApp ordering, grower
supply inquiries, bouquets, quality grades, and an owner admin
with BILLING & POS (invoices, quotations, payments, returns,
PDF bills, WhatsApp bill sharing).

**Owner setup guide (Sinhala, step by step): `README-SINHALA.md`**

## Stack

- React + Vite + Tailwind CSS frontend (`src/`)
- Cloudflare Pages Functions API (`functions/api/`) running the
  action handlers in `server/src/`
- Cloudflare D1 (SQLite) for all data, including uploaded photos
  (chunked in `media_files` / `media_chunks` — no R2, no card)
- Drizzle ORM schema in `server/src/schema.ts`

## Hosting (free tier)

- GitHub private repository → Cloudflare Pages (legacy Pages flow,
  not Workers): build command `npm run build`, output `dist`
- D1 database `sar-flowers-shop`, binding name `DB`
  (see `wrangler.toml`; replace the placeholder `database_id`)
- Apply schema: `npm run db:migrate:remote`
- First storefront load seeds the 7 poster flowers, 5 bouquets and
  4 quality grades with prices/stock left empty for the owner.

## Security notes

- This package contains **no passwords, orders or customer data**.
- The admin password is set by the owner on first opening the
  admin, stored only as a salted PBKDF2 hash in D1, and every
  owner-only action verifies a server-side unlock session token.
  Set it immediately after deploying, before sharing the link.
- Prices and stock start unconfigured on purpose; the owner
  enters real values in the admin.

## Local development

```bash
npm install
npm run build
npx wrangler d1 migrations apply sar-flowers-shop --local
npm run preview   # wrangler pages dev dist
```
