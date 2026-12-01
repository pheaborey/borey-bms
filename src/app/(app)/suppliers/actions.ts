"use server";
import { db } from "@/lib/db"; import { suppliers } from "@/lib/db/schema"; import { and, eq, sql } from "drizzle-orm";
import { requireUser } from "@/lib/server"; import { revalidatePath } from "next/cache"; import { redirect } from "next/navigation";
export async function saveSupplier(_: any, formData: FormData) {
  const { user } = await requireUser("suppliers", true); const id = Number(formData.get("id")||0);
  const data = { name:String(formData.get("name")||"").trim(), phone:String(formData.get("phone")||"").trim(), email:String(formData.get("email")||"").trim(), company:String(formData.get("company")||"").trim(), address:String(formData.get("address")||"").trim(), notes:String(formData.get("notes")||"").trim() };
  if(!data.name) return { error:"Name is required." };
  try { if(id) await db().update(suppliers).set(data).where(and(eq(suppliers.id,id),eq(suppliers.storeId,user.storeId))); else { const [{c}] = await db().select({c:sql<number>`count(*)`}).from(suppliers).where(eq(suppliers.storeId,user.storeId)); await db().insert(suppliers).values({...data, storeId:user.storeId, code:`SUP-${String(Number(c)+1).padStart(4,"0")}`}); } } catch { return { error:"Could not save." }; }
  revalidatePath("/suppliers"); redirect("/suppliers");
}
export async function deleteSupplier(formData: FormData){ const {user}=await requireUser("suppliers",true); const id=Number(formData.get("id")||0); await db().delete(suppliers).where(and(eq(suppliers.id,id),eq(suppliers.storeId,user.storeId))); revalidatePath("/suppliers"); }
