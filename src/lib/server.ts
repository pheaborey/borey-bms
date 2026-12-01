import { db } from "./db";
import { users, settings as settingsTable, rolePermissions, stores } from "./db/schema";
import { and, eq } from "drizzle-orm";
import { getSession } from "./auth";
import { PERMS, CURRENCIES } from "./config";
import { t, type Lang } from "./i18n";
import { redirect } from "next/navigation";

export type Settings = Record<string, string>;
export const DEFAULT_SETTINGS: Settings = {
  auth_generation: "0",
  language: "en",
  theme: "light",
  currency: "USD",
  company_name: "BoreyBMS",
  company_address: "",
  company_phone: "",
  company_email: "",
  tax_rate: "0",
  work_start: "09:00",
  work_end: "18:00",
  break_start: "12:00",
  break_end: "13:00",
};

export async function getSettings(storeId: string): Promise<Settings> {
  const rows = await db().select().from(settingsTable).where(eq(settingsTable.storeId, storeId));
  const s = { ...DEFAULT_SETTINGS };
  for (const r of rows) s[r.key] = r.value;
  return s;
}

export async function setSetting(storeId: string, key: string, value: string) {
  await db().insert(settingsTable).values({ storeId, key, value }).onConflictDoUpdate({
    target: [settingsTable.storeId, settingsTable.key],
    set: { value },
  });
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  const s = await getSettings(session.storeId);
  if (session.authGeneration !== (s.auth_generation || "0")) return null;
  const [u] = await db().select().from(users).where(and(eq(users.id, session.uid), eq(users.storeId, session.storeId), eq(users.active, true)));
  if (!u) return null;
  const perms: Record<string, { view: boolean; write: boolean }> = {};
  if (u.role !== "admin") {
    const rows = await db().select().from(rolePermissions).where(and(eq(rolePermissions.storeId, session.storeId), eq(rolePermissions.role, u.role)));
    for (const r of rows) perms[r.perm] = { view: r.canView, write: r.canWrite };
  }
  return { ...u, perms, session };
}

export function can(user: any, perm: string, write = false) {
  if (!user) return false;
  const p = PERMS[perm];
  if (!p) return false;
  if (user.role === "admin") return true;
  const saved = user.perms?.[perm];
  if (saved) return write ? saved.view && saved.write : saved.view;
  return write ? p.write.includes(user.role) : p.view.includes(user.role);
}

export async function requireUser(perm?: string, write = false) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (perm && !can(user, perm, write)) redirect("/dashboard");
  const s = await getSettings(user.storeId);
  const lang = (s.language || "en") as Lang;
  return { user, settings: s, lang, t: (key: string, vars?: any) => t(lang, key, vars) };
}

export function fmtMoney(value: number, settings: Settings) {
  const cur = settings.currency || "USD";
  const spec = CURRENCIES[cur] || CURRENCIES.USD;
  const n = Number(value || 0);
  const text = spec.decimals === 0 ? Math.round(n).toLocaleString("en-US") : n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return spec.position === "prefix" ? `${spec.symbol}${text}` : `${text} ${spec.symbol}`;
}
