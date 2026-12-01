# BoreyBMS

A modern, responsive Business Management System rebuilt from the original BoreyBMS (FastAPI/Jinja/SQLite) into **Next.js 16 (App Router, TypeScript, Tailwind 4)** for deployment on **Vercel** with **PostgreSQL (Neon)**.

## Features

- Dashboard KPIs and 14-day sales trend
- Users, employees, customers, suppliers
- Categories, products (image upload), stock movements/adjustments
- Purchases (create/receive/cancel), sales history, void, invoices/print
- POS checkout with server-side totals, tax, stock checks
- Expenses, reports with date range and CSV exports
- Attendance roster, check-in/out/absent/leave, admin adjustment
- Role permissions (admin/manager/cashier/staff), multi-store support
- Settings (company, currency, language, theme, work hours)
- Cloud backup export/restore (JSON) scoped to current store
- Product catalogue
- Public per-store storefront with live products/categories, cart, guest checkout, optional customer accounts, and order history

## Tech Stack

- Next.js 16 App Router, React 19, TypeScript
- Tailwind CSS 4
- Drizzle ORM + `@neondatabase/serverless` (Neon Postgres)
- Auth: signed JWT cookie (`jose`) + `bcryptjs` (legacy PBKDF2 verify supported)

## Local Development

1. Install dependencies:

```bash
npm install
```

2. Create `.env.local`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DB?sslmode=require"
SESSION_SECRET="replace-with-a-long-random-secret-at-least-32-chars"
BMS_ADMIN_USERNAME="admin"
BMS_ADMIN_PASSWORD="change-this-password"
BMS_ADMIN_NAME="Administrator"
BMS_ADMIN_EMAIL="admin@example.com"
BMS_COMPANY_NAME="BoreyBMS"
```

3. Start dev server:

```bash
npm run dev
```

Open http://localhost:3000. On first run, the app auto-bootstraps required tables and seeds the default store/admin if missing.

## Database Setup (Neon)

1. Create a Neon Postgres database.
2. Copy the connection string to `DATABASE_URL`.
3. Either let the app auto-bootstrap on first request, or push schema explicitly:

```bash
npx drizzle-kit push
```

> The app includes runtime bootstrap (`ensureBootstrap`) for convenience on Vercel/Neon. For controlled migrations in production, prefer Drizzle migrations/push as part of deployment.

## Deploy to Vercel

1. Push this project to Git.
2. Import into Vercel.
3. Set environment variables in Vercel Project Settings → **Production** (and Preview if used):
   - `DATABASE_URL` - Neon Postgres connection string
   - `SESSION_SECRET` - long random secret (32+ chars)
   - `BMS_ADMIN_USERNAME`
   - `BMS_ADMIN_PASSWORD`
   - `BMS_ADMIN_NAME` (optional)
   - `BMS_ADMIN_EMAIL` (optional)
   - `BMS_COMPANY_NAME` (optional)
4. Deploy (or **Redeploy** after adding/changing variables — Vercel does not apply new variables to existing deployments).

The connection string can also come from any of these names, so Neon/Vercel integrations work without renaming:
`POSTGRES_URL`, `POSTGRES_PRISMA_URL`, `NEON_DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `POSTGRES_URL_NON_POOLING`.
The session secret can also come from `BMS_SESSION_SECRET` or `AUTH_SECRET`.

## Troubleshooting a deployment

Open **`/setup`** on the deployed site. It checks the database URL, the connection, the bootstrap tables, and the session secret, and prints the real error message (without secrets). **`/api/health`** returns the same report as JSON (HTTP 200 when ready, 503 otherwise).

- `Database is not configured` → no connection string is visible in the running deployment. Add `DATABASE_URL` for the **Production** environment, then redeploy.
- `The app is not fully configured` + a connection error → the Neon project may be paused/unreachable, or the string is for a deleted branch.
- `Session secret is missing or shorter than 32 characters` → set `SESSION_SECRET` and redeploy.
- If the login page shows a "Setup incomplete" banner, follow its link to `/setup`.

## Notes

- **No local SQLite/file DB**: all data is stored in Postgres.
- **Product images** are stored as base64 in the database and served via `/api/products/[id]/image`.
- **Backups** are JSON exports/imports for the current store (cloud adaptation of original SQLite backup).
- **Multi-store**: stores are scoped by `store_id` in the same Postgres database. Admins can create/open stores from the Stores page.
- **Storefronts**: admins can open a store's public shop from Stores → **View storefront**, or use `/shop/{store-id}`. Customer accounts are store-specific; guest checkout is also available. Website orders appear in Sales as pending and unpaid. Staff with Sales write access can update fulfillment status from the sale detail page; only Completed marks the sale paid, includes it in revenue, and deducts inventory. Any other status resets the sale and invoice to Pending and unpaid; moving an order away from Completed restores inventory. Stock checks, updates, and movement records are applied together.
- Change the default admin password immediately after first login.

## Scripts

```bash
npm run dev      # start dev server
npm run build    # production build
npm run start    # start production server
npm run lint     # lint
```
