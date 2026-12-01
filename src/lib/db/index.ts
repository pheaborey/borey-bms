import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";
import { databaseUrl, DB_URL_ENV_NAMES } from "../env";

function getDb() {
  const cfg = databaseUrl();
  if (!cfg) {
    throw new Error(
      `Database is not configured. Add one of these environment variables to your deployment: ${DB_URL_ENV_NAMES.join(", ")}.`,
    );
  }
  const sql = neon(cfg.url);
  return drizzle(sql, { schema });
}

// Lazy singleton for serverless
let _db: ReturnType<typeof getDb> | null = null;
export function db() {
  if (!_db) _db = getDb();
  return _db;
}

export type DB = ReturnType<typeof db>;
