"use server";
import { randomUUID } from "crypto";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { customers, stores } from "@/lib/db/schema";
import { createStorefrontSession, clearStorefrontSession, hashPassword, verifyPassword } from "@/lib/auth";
import { ensureBootstrap } from "@/lib/bootstrap";

export type AccountActionState = { error?: string } | null;

function isUniqueViolation(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}

export async function registerStorefrontAccount(storeId: string, _: AccountActionState, formData: FormData): Promise<AccountActionState> {
  await ensureBootstrap();
  const [store] = await db().select({ id: stores.id }).from(stores).where(eq(stores.id, storeId));
  if (!store) return { error: "This store could not be found." };

  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const phone = String(formData.get("phone") || "").trim();
  const address = String(formData.get("address") || "").trim();
  const password = String(formData.get("password") || "");
  const confirmation = String(formData.get("confirm_password") || "");

  if (!name || name.length > 120) return { error: "Enter your name (up to 120 characters)." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return { error: "Enter a valid email address." };
  if (phone.length > 40 || address.length > 300) return { error: "Phone or address is too long." };
  if (password.length < 8 || password.length > 128) return { error: "Password must be between 8 and 128 characters." };
  if (password !== confirmation) return { error: "Passwords do not match." };

  const [existing] = await db().select({ id: customers.id }).from(customers).where(and(
    eq(customers.storeId, storeId),
    sql`lower(${customers.email}) = ${email}`,
    isNotNull(customers.passwordHash),
  ));
  if (existing) return { error: "An account already uses this email. Sign in instead." };

  let customerId: number;
  try {
    const [customer] = await db().insert(customers).values({
      storeId,
      code: `WEB-${randomUUID()}`,
      name,
      email,
      phone: phone || null,
      address: address || null,
      passwordHash: await hashPassword(password),
    }).returning({ id: customers.id });
    customerId = customer.id;
  } catch (error) {
    if (isUniqueViolation(error)) return { error: "An account already uses this email. Sign in instead." };
    throw error;
  }

  await createStorefrontSession({ customerId, storeId });
  redirect(`/shop/${encodeURIComponent(storeId)}`);
}

export async function loginStorefrontAccount(storeId: string, _: AccountActionState, formData: FormData): Promise<AccountActionState> {
  await ensureBootstrap();
  const [store] = await db().select({ id: stores.id }).from(stores).where(eq(stores.id, storeId));
  if (!store) return { error: "This store could not be found." };

  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  if (!email || !password) return { error: "Enter your email and password." };

  const [customer] = await db().select({
    id: customers.id,
    passwordHash: customers.passwordHash,
  }).from(customers).where(and(
    eq(customers.storeId, storeId),
    sql`lower(${customers.email}) = ${email}`,
    isNotNull(customers.passwordHash),
  ));
  if (!customer?.passwordHash || !(await verifyPassword(password, customer.passwordHash))) {
    return { error: "Email or password is incorrect." };
  }

  await createStorefrontSession({ customerId: customer.id, storeId });
  redirect(`/shop/${encodeURIComponent(storeId)}`);
}

export async function logoutStorefrontAccount(storeId: string) {
  await clearStorefrontSession();
  redirect(`/shop/${encodeURIComponent(storeId)}`);
}
