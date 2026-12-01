"use server";
import { db } from "@/lib/db"; import { expenses } from "@/lib/db/schema"; import { and, eq } from "drizzle-orm";
import { requireUser } from "@/lib/server"; import { revalidatePath } from "next/cache"; import { redirect } from "next/navigation";
export async function saveExpense(_: any, formData: FormData) {
  const { user } = await requireUser("expenses", true); const id = Number(formData.get("id")||0);
  const data = { category: String(formData.get("category")||"other"), amount: Number(formData.get("amount")||0), expenseDate: String(formData.get("expense_date")||""), note: String(formData.get("note")||"") };
  if (!data.amount || data.amount <= 0) return { error: "Amount must be greater than 0." };
  try { if(id) await db().update(expenses).set(data).where(and(eq(expenses.id,id),eq(expenses.storeId,user.storeId))); else await db().insert(expenses).values({...data, storeId:user.storeId, userId:user.id}); } catch { return { error:"Could not save." }; }
  revalidatePath("/expenses"); redirect("/expenses");
}
export async function deleteExpense(formData: FormData){ const {user}=await requireUser("expenses",true); const id=Number(formData.get("id")||0); await db().delete(expenses).where(and(eq(expenses.id,id),eq(expenses.storeId,user.storeId))); revalidatePath("/expenses"); }
