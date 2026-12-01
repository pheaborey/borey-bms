// Central place for reading deployment configuration.
// Vercel/Neon integrations use different variable names, so accept the common aliases.

const DB_URL_KEYS = [
  "DATABASE_URL",
  "POSTGRES_URL",
  "POSTGRES_PRISMA_URL",
  "NEON_DATABASE_URL",
  "DATABASE_URL_UNPOOLED",
  "POSTGRES_URL_NON_POOLING",
] as const;

const SECRET_KEYS = ["SESSION_SECRET", "BMS_SESSION_SECRET", "AUTH_SECRET"] as const;

export const DB_URL_ENV_NAMES = DB_URL_KEYS;
export const SECRET_ENV_NAMES = SECRET_KEYS;

export function databaseUrl(): { url: string; key: string } | null {
  for (const key of DB_URL_KEYS) {
    const value = process.env[key]?.trim();
    if (value) return { url: value, key };
  }
  return null;
}

export function sessionSecret(): string | null {
  for (const key of SECRET_KEYS) {
    const value = process.env[key]?.trim();
    if (value && value.length >= 32) return value;
  }
  return null;
}

export function sessionSecretInfo(): { key: string | null; length: number } {
  for (const key of SECRET_KEYS) {
    const value = process.env[key]?.trim();
    if (value) return { key, length: value.length };
  }
  return { key: null, length: 0 };
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    const cause = (error as any).cause;
    return cause instanceof Error ? `${error.message} (${cause.message})` : error.message;
  }
  return String(error);
}

// Keep error text useful without leaking the connection string or password.
export function redact(text: string): string {
  let out = String(text);
  const cfg = databaseUrl();
  if (cfg) out = out.split(cfg.url).join("<database-url>");
  out = out.replace(/postgres(?:ql)?:\/\/[^\s"'`]+/gi, "<database-url>");
  out = out.replace(/(password\s*=\s*)[^&\s"'`]+/gi, "$1<redacted>");
  return out;
}

export type EnvReport = {
  database: { configured: boolean; key: string | null };
  sessionSecret: { configured: boolean; key: string | null; length: number; valid: boolean };
  seedAdmin: boolean;
  environment: string;
  vercel: boolean;
};

export function envReport(): EnvReport {
  const dbCfg = databaseUrl();
  const secret = sessionSecretInfo();
  return {
    database: { configured: !!dbCfg, key: dbCfg?.key ?? null },
    sessionSecret: {
      configured: secret.length > 0,
      key: secret.key,
      length: secret.length,
      valid: !!sessionSecret(),
    },
    seedAdmin: !!(process.env.BMS_ADMIN_USERNAME || process.env.BMS_ADMIN_PASSWORD),
    environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "unknown",
    vercel: !!process.env.VERCEL,
  };
}
