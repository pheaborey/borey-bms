import { db } from "./db";
import { ensureBootstrap } from "./bootstrap";
import { envReport, errorMessage, redact, type EnvReport } from "./env";
import { stores, users } from "./db/schema";
import { sql } from "drizzle-orm";

export type DbState = {
  reachable: boolean;
  bootstrapped: boolean;
  stores?: number;
  users?: number;
  error: string | null;
};

export type Diagnostics = {
  ok: boolean;
  env: EnvReport;
  database: DbState;
  checkedAt: string;
};

export async function inspectDeployment(): Promise<Diagnostics> {
  const env = envReport();
  const database: DbState = { reachable: false, bootstrapped: false, error: null };

  if (!env.database.configured) {
    database.error =
      "No database connection string found. Add DATABASE_URL (Neon) to the Production environment and redeploy.";
    return { ok: false, env, database, checkedAt: new Date().toISOString() };
  }

  try {
    await db().execute(sql`select 1`);
    database.reachable = true;
  } catch (error) {
    database.error = redact(errorMessage(error));
    return { ok: false, env, database, checkedAt: new Date().toISOString() };
  }

  try {
    await ensureBootstrap();
    database.bootstrapped = true;
    const [storeCount] = await db().select({ n: sql<number>`count(*)::int` }).from(stores);
    const [userCount] = await db().select({ n: sql<number>`count(*)::int` }).from(users);
    database.stores = Number(storeCount?.n ?? 0);
    database.users = Number(userCount?.n ?? 0);
  } catch (error) {
    database.error = redact(errorMessage(error));
  }

  return {
    ok: database.bootstrapped && env.sessionSecret.valid,
    env,
    database,
    checkedAt: new Date().toISOString(),
  };
}
