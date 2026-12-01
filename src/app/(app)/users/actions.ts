"use server";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { and, eq, ne, count } from "drizzle-orm";
import { requireUser } from "@/lib/server";
import { hashPassword } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const ROLES = ["admin","manager","cashier","staff"];
export async function saveUser(_: any, formData: FormData) {
  const { user } = await requireUser("users", true);
  const id = Number(formData.get("id")||0);
  const fullName = String(formData.get("full_name")||"").trim();
  const username = String(formData.get("username")||"").trim().toLowerCase();
  const email = String(formData.get("email")||"").trim() || null;
  const role = String(formData.get("role")||"cashier");
  const password = String(formData.get("password")||"");
  const active = formData.get("active") === "1";
  if (!fullName || !username) return { error: "Name and username are required." };
  if (!ROLES.includes(role)) return { error: "Invalid role." };
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) return { error: "Username must be 3-32 chars: lowercase letters, digits, . _ -" };
  if (!id && password.length < 8) return { error: "Password must be at least 8 characters." };
  if (id && password && password.length < 8) return { error: "Password must be at least 8 characters." };
  try {
    if (id) {
      const [target] = await db().select().from(users).where(and(eq(users.id,id), eq(users.storeId,user.storeId)));
      if (!target) return { error: "Not found." };
      if (target.role === "admin" && (!active || role !== "admin")) {
        const admins = await db().select({id:users.id}).from(users).where(and(eq(users.storeId,user.storeId), eq(users.role,"admin"), eq(users.active,true), ne(users.id,id)));
        if (admins.length === 0) return { error: "Cannot remove the last active admin." };
      }
      const patch: any = { fullName, username, email, role, active };
      if (password) patch.passwordHash = await hashPassword(password);
      await db().update(users).set(patch).where(and(eq(users.id,id), eq(users.storeId,user.storeId)));
    } else {
      await db().insert(users).values({ storeId:user.storeId, username, passwordHash: await hashPassword(password), fullName, email, role, active });
    }
  } catch { return { error: "Could not save user (username may be duplicate)." }; }
  revalidatePath("/users"); redirect("/users");
}

export async function deleteUser(formData: FormData) {
  const { user } = await requireUser("users", true);
  const id = Number(formData.get("id")||0);
  if (id === user.id) return;
  const [target] = await db().select().from(users).where(and(eq(users.id,id), eq(users.storeId,user.storeId)));
  if (!target) return;
  if (target.role === "admin" && target.active) {
    const admins = await db().select({id:users.id}).from(users).where(and(eq(users.storeId,user.storeId), eq(users.role,"admin"), eq(users.active,true), ne(users.id,id)));
    if (admins.length === 0) return;
  }
  await db().delete(users).where(and(eq(users.id,id), eq(users.storeId,user.storeId)));
  revalidatePath("/users");
}
