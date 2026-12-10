# Med Relief Pharmacy — Catalogue & Enquiry Platform

Monorepo (npm workspaces):

```
apps/
  api/     Node.js + Hono REST API, PostgreSQL       → http://localhost:4000
    migrations/   SQL migrations (run in order, tracked in schema_migrations)
    scripts/      migrate.ts, seed.ts
    src/          routes → services → repositories (only layer that touches SQL)
                  providers/ email · storage · turnstile (swappable: SES, S3, …)
  web/     Customer website — Next.js + TanStack Query  → http://localhost:3000
  admin/   Admin panel      — Next.js + TanStack Query  → http://localhost:3001
packages/
  shared/  Zod schemas, types & helpers used by API and both apps
docs/legacy-phase1-cloudflare.zip   previous Cloudflare/D1 version (backup)
```

## Run locally

Requires Node 20+ and Docker Desktop, or your own PostgreSQL.

```bash
npm install
npm install-scripts approve sharp esbuild   # allow native image library
npm run db:up                               # Postgres in Docker on port 5433
cp apps/api/.env.example apps/api/.env      # set APP_SECRET to a long random string
npm run db:migrate
ADMIN_EMAIL=you@yourshop.in npm run db:seed # (PowerShell: $env:ADMIN_EMAIL="you@yourshop.in"; npm run db:seed)

npm run dev:api     # terminal 1
npm run dev:web     # terminal 2
npm run dev:admin   # terminal 3
```

To use an existing PostgreSQL instead of Docker, create a database and set `DATABASE_URL` in `apps/api/.env`.

**Admin login (dev):** open http://localhost:3001, enter the seeded admin email. With no `RESEND_API_KEY`,
the 6-digit code is printed in the API terminal. In production set `RESEND_API_KEY` + `EMAIL_FROM` (verified domain).

Both frontends proxy `/api` and `/uploads` to the API, so the admin session cookie stays same-origin.

## Key decisions
- **Money in paise** (integer) — no rounding errors.
- **Availability derived from stock** (In stock / Few left / Out of stock) — never stored, can't mislead. Exact stock counts are not exposed publicly.
- **New products are hidden** until published. **Prescription-only (Rx / Schedule H, H1, X)** products are never returned by public APIs, even if marked visible.
- **Enquiry items snapshot** name, SKU and price from the DB — client-sent prices/names are ignored.
- **Duplicate guard:** same mobile + same items within 10 minutes returns the existing reference.
- **UTM attribution:** first-touch UTM/referrer per visit (Instagram/Facebook in-app referrers auto-detected), stored on the enquiry; WhatsApp button clicks are also counted. Dashboard shows enquiries by source.
- **Rate limits** in a Postgres table (no paid service), configured in `apps/api/src/config.ts`.
- **OTP:** 6 digits, HMAC-hashed, 5-min expiry, 5 attempts, 60 s resend cooldown, single-use, no email enumeration.
- **Sessions:** random token in an HttpOnly, SameSite=Lax (Secure in prod) cookie; only its hash is stored; logout revokes.
- **Images:** type/size validated, auto-rotated, resized to ≤1200 px, converted to WebP; stored via `StorageProvider` (local disk now, S3/R2 later).

## API overview
Public: `GET /api/settings/public`, `GET /api/categories`, `GET /api/products?q&category&sort&page&pageSize`,
`GET /api/products/:slug`, `POST /api/enquiries`, `POST /api/whatsapp-clicks`

Admin (`/api/admin`, session required except OTP endpoints): `auth/request-otp`, `auth/verify-otp`, `auth/me`, `auth/logout`,
`dashboard/stats`, `categories` (CRUD), `products` (CRUD, `PATCH` quick toggles, `POST/DELETE :id/image`),
`enquiries` (list/filter, detail, `PUT :id/status`, `POST :id/notes`, `DELETE`), `settings` (`GET/PUT`, `POST/DELETE logo`).

## Before going live
- Set the real **WhatsApp number, phone, address, social links** in Admin → Shop settings.
- Replace sample products with your **verified, permitted catalogue**; confirm online display/marketing rules with your pharmacy regulator.
- Set `NODE_ENV=production`, a strong `APP_SECRET`, `TURNSTILE_SECRET` (+ `NEXT_PUBLIC_TURNSTILE_SITE_KEY` in web), `RESEND_API_KEY`.
- Have the privacy policy template reviewed. Schedule `pg_dump` backups of the database and the `uploads/` folder.
