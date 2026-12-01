"use server";
import { db } from "@/lib/db"; import { customers } from "@/lib/db/schema"; import { and, eq, sql } from "drizzle-orm";
import { requireUser } from "@/lib/server"; import { revalidatePath } from "next/cache"; import { redirect } from "next/navigation";

export async function saveCustomer(_: any, formData: FormData) {
  const { user } = await requireUser("customers", true);
  const id = Number(formData.get("id")||0);
  const data = {
    name: String(formData.get("name")||"").trim(),
    phone: String(formData.get("phone")||"").trim(),
    email: String(formData.get("email")||"").trim(),
    company: String(formData.get("company")||"").trim(),
    address: String(formData.get("address")||"").trim(),
    notes: String(formData.get("notes")||"").trim(),
  };
  if (!data.name) return { error: "Name is required." };
  try {
    if (id) await db().update(customers).set(data).where(and(eq(customers.id,id), eq(customers.storeId,user.storeId)));
    else {
      const [{ c }] = await db().select({ c: sql<number>`count(*)` }).from(customers).where(eq(customers.storeId, user.storeId));
      await db().insert(customers).values({ ...data, storeId: user.storeId, code: `CUS-${String(Number(c)+1).padStart(4,"0")}` });
    }
  } catch { return { error: "Could not save." }; }
  revalidatePath("/customers"); redirect("/customers");
}
export async function deleteCustomer(formData: FormData) {
  const { user } = await requireUser("customers", true);
  const id = Number(formData.get("id")||0);
  await db().delete(customers).where(and(eq(customers.id,id), eq(customers.storeId,user.storeId)));
  revalidatePath("/customers");
}
