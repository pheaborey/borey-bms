"use server";
import { db } from "@/lib/db";
import { stores, settings as settingsTable, users } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { requireUser, DEFAULT_SETTINGS } from "@/lib/server";
import { clearSession, createSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { errorMessage, redact } from "@/lib/env";

type CreateStoreState = { error?: string; ok?: boolean } | null;

function slug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "store";
}

function isUniqueConstraintViolation(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}

export async function createStore(_: CreateStoreState, formData: FormData): Promise<Exclude<CreateStoreState, null>> {
  const { user } = await requireUser("stores", true);
  const name = String(formData.get("name")||"").trim();
  if (!name || name.length > 80) return { error: "Store name is required (max 80 chars)." };
  const [existingName] = await db().select({ id: stores.id }).from(stores).where(eq(stores.name, name));
  if (existingName) return { error: "A store with this name already exists." };
  const base = slug(name);
  let id = base;
  for (let i=1; i<50; i++) {
    const [ex] = await db().select({id:stores.id}).from(stores).where(eq(stores.id, id));
    if (!ex) break;
    id = `${base}-${i}`;
  }
  const settings = Object.entries({ ...DEFAULT_SETTINGS, company_name: name }).map(([key, value]) => ({
    storeId: id,
    key,
    value,
  }));
  try {
    await db().batch([
      db().insert(stores).values({ id, name }),
      db().insert(settingsTable).values(settings),
      db().insert(users).values({ storeId:id, username:user.username, passwordHash:user.passwordHash, fullName:user.fullName, email:user.email, role:"admin", active:true }),
    ]);
  } catch (error) {
    console.error("Store creation failed:", redact(errorMessage(error)));
    if (isUniqueConstraintViolation(error)) return { error: "A store with this name or ID already exists." };
    return { error: "Store creation failed. Please try again or contact support." };
  }
  revalidatePath("/stores");
  return { ok: true };
}

export async function openStore(formData: FormData) {
  const { user } = await requireUser("stores", true);
  const storeId = String(formData.get("store_id")||"");
  if (storeId === user.storeId) return;
  const [s] = await db().select({id:stores.id}).from(stores).where(eq(stores.id, storeId));
  if (!s) return;
  const [targetUser] = await db().select().from(users).where(and(eq(users.storeId, storeId), eq(users.username, user.username), eq(users.active, true)));
  if (!targetUser) { await clearSession(); redirect("/login"); }
  const { getSettings } = await import("@/lib/server");
  const st = await getSettings(storeId);
  await createSession({ uid: targetUser.id, storeId, role: targetUser.role, authGeneration: st.auth_generation || "0" });
  redirect("/dashboard");
}
