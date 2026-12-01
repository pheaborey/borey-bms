"use server";
import { db } from "@/lib/db";
import { users, settings as settingsTable } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { verifyPassword, createSession } from "@/lib/auth";
import { ensureBootstrap } from "@/lib/bootstrap";
import { redirect } from "next/navigation";

export async function loginAction(_: any, formData: FormData) {
  try {
    await ensureBootstrap();
  } catch {
    return { error: "The database is not ready. Open /setup to see what is missing." };
  }

  const username = String(formData.get("username") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  try {
    const [u] = await db().select().from(users).where(and(eq(users.storeId, "default"), eq(users.username, username)));
    if (!u || !u.active || !(await verifyPassword(password, u.passwordHash))) {
      return { error: "Invalid username or password." };
    }
    const [gen] = await db().select().from(settingsTable).where(and(eq(settingsTable.storeId, u.storeId), eq(settingsTable.key, "auth_generation")));
    await createSession({ uid: u.id, storeId: u.storeId, role: u.role, authGeneration: gen?.value || "0" });
  } catch {
    return { error: "The server is not configured correctly. Open /setup to see what is missing." };
  }
  redirect("/dashboard");
}
