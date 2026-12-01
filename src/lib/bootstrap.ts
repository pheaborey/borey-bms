import { db } from "./db";
import { stores, users, settings } from "./db/schema";
import { eq, sql } from "drizzle-orm";
import { hashPassword } from "./auth";

let booted = false;
let bootPromise: Promise<void> | null = null;

const DDL = `
CREATE TABLE IF NOT EXISTS stores (
  id text PRIMARY KEY,
  name text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS users (
  id serial PRIMARY KEY,
  store_id text NOT NULL REFERENCES stores(id),
  username text NOT NULL,
  password_hash text NOT NULL,
  full_name text NOT NULL,
  email text,
  role text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(store_id, username)
);
CREATE TABLE IF NOT EXISTS role_permissions (
  store_id text NOT NULL REFERENCES stores(id),
  role text NOT NULL,
  perm text NOT NULL,
  can_view boolean NOT NULL DEFAULT false,
  can_write boolean NOT NULL DEFAULT false,
  PRIMARY KEY(store_id, role, perm)
);
CREATE TABLE IF NOT EXISTS employees (
  id serial PRIMARY KEY, store_id text NOT NULL REFERENCES stores(id), code text NOT NULL, full_name text NOT NULL,
  phone text, email text, department text, position text, salary real NOT NULL DEFAULT 0, hire_date text,
  status text NOT NULL DEFAULT 'active', created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(store_id, code)
);
CREATE TABLE IF NOT EXISTS customers (
  id serial PRIMARY KEY, store_id text NOT NULL REFERENCES stores(id), code text NOT NULL, name text NOT NULL,
  phone text, email text, address text, company text, notes text, password_hash text, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(store_id, code)
);
ALTER TABLE customers ADD COLUMN IF NOT EXISTS password_hash text;
CREATE UNIQUE INDEX IF NOT EXISTS customers_store_account_email ON customers(store_id, lower(email)) WHERE password_hash IS NOT NULL AND email IS NOT NULL;
CREATE TABLE IF NOT EXISTS suppliers (
  id serial PRIMARY KEY, store_id text NOT NULL REFERENCES stores(id), code text NOT NULL, name text NOT NULL,
  phone text, email text, address text, company text, notes text, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(store_id, code)
);
CREATE TABLE IF NOT EXISTS categories (
  id serial PRIMARY KEY, store_id text NOT NULL REFERENCES stores(id), name text NOT NULL, description text, UNIQUE(store_id, name)
);
CREATE TABLE IF NOT EXISTS products (
  id serial PRIMARY KEY, store_id text NOT NULL REFERENCES stores(id), sku text NOT NULL, name text NOT NULL,
  category_id integer, cost real NOT NULL DEFAULT 0, price real NOT NULL DEFAULT 0, stock real NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT 'pcs', reorder_level real NOT NULL DEFAULT 5, description text, image_data text, image_mime text,
  active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(store_id, sku)
);
CREATE TABLE IF NOT EXISTS stock_moves (
  id serial PRIMARY KEY, store_id text NOT NULL REFERENCES stores(id), product_id integer NOT NULL, kind text NOT NULL,
  qty real NOT NULL, balance_after real NOT NULL, ref text, note text, user_id integer, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS purchase_orders (
  id serial PRIMARY KEY, store_id text NOT NULL REFERENCES stores(id), number text NOT NULL, supplier_id integer NOT NULL,
  status text NOT NULL, order_date text NOT NULL, notes text, total real NOT NULL DEFAULT 0, user_id integer,
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(store_id, number)
);
CREATE TABLE IF NOT EXISTS purchase_items (
  id serial PRIMARY KEY, store_id text NOT NULL REFERENCES stores(id), po_id integer NOT NULL, product_id integer NOT NULL,
  qty real NOT NULL, cost real NOT NULL, line_total real NOT NULL
);
CREATE TABLE IF NOT EXISTS sales (
  id serial PRIMARY KEY, store_id text NOT NULL REFERENCES stores(id), number text NOT NULL, customer_id integer,
  status text NOT NULL, fulfillment_status text NOT NULL DEFAULT 'not_applicable', stock_deducted boolean NOT NULL DEFAULT false,
  sale_date text NOT NULL, subtotal real NOT NULL, discount real NOT NULL DEFAULT 0,
  tax_rate real NOT NULL DEFAULT 0, tax real NOT NULL DEFAULT 0, total real NOT NULL, paid real NOT NULL DEFAULT 0,
  change_due real NOT NULL DEFAULT 0, payment_method text NOT NULL, notes text, user_id integer,
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(store_id, number)
);
ALTER TABLE sales ADD COLUMN IF NOT EXISTS fulfillment_status text NOT NULL DEFAULT 'not_applicable';
ALTER TABLE sales ADD COLUMN IF NOT EXISTS stock_deducted boolean NOT NULL DEFAULT false;
UPDATE sales SET fulfillment_status = 'pending'
  WHERE fulfillment_status = 'not_applicable' AND notes LIKE 'Website order — pay on delivery or at pickup%';
UPDATE sales SET status = 'paid', paid = total, change_due = 0
  WHERE fulfillment_status = 'completed' AND status = 'pending'
    AND notes LIKE 'Website order — pay on delivery or at pickup%';
UPDATE sales SET status = 'pending', paid = 0, change_due = 0
  WHERE fulfillment_status <> 'completed'
    AND notes LIKE 'Website order — pay on delivery or at pickup%';
CREATE TABLE IF NOT EXISTS sale_items (
  id serial PRIMARY KEY, store_id text NOT NULL REFERENCES stores(id), sale_id integer NOT NULL, product_id integer NOT NULL,
  name text NOT NULL, qty real NOT NULL, price real NOT NULL, cost real NOT NULL, line_total real NOT NULL
);
CREATE TABLE IF NOT EXISTS expenses (
  id serial PRIMARY KEY, store_id text NOT NULL REFERENCES stores(id), category text NOT NULL, amount real NOT NULL,
  expense_date text NOT NULL, note text, user_id integer, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS attendance (
  id serial PRIMARY KEY, store_id text NOT NULL REFERENCES stores(id), employee_id integer NOT NULL, work_date text NOT NULL,
  check_in text, check_out text, status text NOT NULL, note text, UNIQUE(store_id, employee_id, work_date)
);
CREATE TABLE IF NOT EXISTS settings (
  store_id text NOT NULL REFERENCES stores(id), key text NOT NULL, value text NOT NULL, PRIMARY KEY(store_id, key)
);
`;

const DDL_STATEMENTS = DDL.split(";").map((s) => s.trim()).filter(Boolean);

// Postgres returns these when two serverless instances create the same object at the
// same time. That is expected during a cold start on a fresh database, so ignore it.
function isConcurrentDdlError(error: unknown) {
  const e = error as any;
  const code = String(e?.code ?? e?.cause?.code ?? "");
  const message = String(e?.message ?? "");
  if (["42P07", "42710", "23505", "42P16"].includes(code)) return true;
  return /already exists|duplicate (table|object|key)|tuple concurrently updated/i.test(message);
}

async function runDdl() {
  const d = db();
  for (const stmt of DDL_STATEMENTS) {
    try {
      await d.execute(sql.raw(stmt));
    } catch (error) {
      if (isConcurrentDdlError(error)) continue;
      throw error;
    }
  }

  // Verify the schema is really usable (also catches a partially created database).
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      await d.select().from(settings).limit(1);
      return;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
    }
  }
  throw new Error(
    `Database tables are not ready after bootstrap: ${lastError instanceof Error ? lastError.message : String(lastError)}`,
  );
}

async function seed() {
  const d = db();

  await d
    .insert(stores)
    .values({ id: "default", name: process.env.BMS_COMPANY_NAME || "BoreyBMS" })
    .onConflictDoNothing();

  const [admin] = await d.select().from(users).where(eq(users.storeId, "default"));
  if (!admin) {
    const username = (process.env.BMS_ADMIN_USERNAME || "admin").toLowerCase();
    const password = process.env.BMS_ADMIN_PASSWORD || "admin12345";
    await d
      .insert(users)
      .values({
        storeId: "default",
        username,
        passwordHash: await hashPassword(password),
        fullName: process.env.BMS_ADMIN_NAME || "Administrator",
        email: process.env.BMS_ADMIN_EMAIL || null,
        role: "admin",
        active: true,
      })
      .onConflictDoNothing();
  }

  const defaults: Record<string, string> = {
    auth_generation: "0",
    language: "en",
    theme: "light",
    currency: "USD",
    company_name: process.env.BMS_COMPANY_NAME || "BoreyBMS",
    company_address: "",
    company_phone: "",
    company_email: "",
    tax_rate: "0",
    work_start: "09:00",
    work_end: "18:00",
    break_start: "12:00",
    break_end: "13:00",
  };
  await d
    .insert(settings)
    .values(Object.entries(defaults).map(([key, value]) => ({ storeId: "default", key, value })))
    .onConflictDoNothing();
}

async function bootstrap() {
  await runDdl();
  await seed();
}

export async function ensureBootstrap() {
  if (booted) return;
  if (!bootPromise) {
    bootPromise = bootstrap()
      .then(() => {
        booted = true;
      })
      .finally(() => {
        bootPromise = null;
      });
  }
  await bootPromise;
}
