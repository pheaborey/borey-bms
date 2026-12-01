"use server";
import { db } from "@/lib/db";
import { stores, settings as settingsTable, users } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { requireUser, DEFAULT_SETTINGS } from "@/lib/server";
import { clearSession, createSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function slug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "store";
}

export async function createStore(_: any, formData: FormData) {
  const { user } = await requireUser("stores", true);
  const name = String(formData.get("name")||"").trim();
  if (!name || name.length > 80) return { error: "Store name is required (max 80 chars)." };
  const base = slug(name);
  let id = base;
  for (let i=1; i<50; i++) {
    const [ex] = await db().select({id:stores.id}).from(stores).where(eq(stores.id, id));
    if (!ex) break;
    id = `${base}-${i}`;
  }
  try {
    await db().transaction(async (tx) => {
      await tx.insert(stores).values({ id, name });
      const defs = { ...DEFAULT_SETTINGS, company_name: name };
      for (const [k,v] of Object.entries(defs)) await tx.insert(settingsTable).values({ storeId:id, key:k, value:v }).onConflictDoNothing();
      // copy current admin into new store so it can be accessed
      await tx.insert(users).values({ storeId:id, username:user.username, passwordHash:user.passwordHash, fullName:user.fullName, email:user.email, role:"admin", active:true });
    });
  } catch { return { error: "Could not create store (name may exist)." }; }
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
