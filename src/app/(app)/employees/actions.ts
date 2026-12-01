"use server";
import { db } from "@/lib/db";
import { employees, attendance } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { requireUser } from "@/lib/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function saveEmployee(_: any, formData: FormData) {
  const { user } = await requireUser("employees", true);
  const id = Number(formData.get("id")||0);
  const fullName = String(formData.get("full_name")||"").trim();
  if (!fullName) return { error: "Name is required." };
  const phone = String(formData.get("phone")||"").trim() || null;
  const email = String(formData.get("email")||"").trim() || null;
  const department = String(formData.get("department")||"").trim() || null;
  const position = String(formData.get("position")||"").trim() || null;
  const salary = Number(formData.get("salary")||0);
  const hireDate = String(formData.get("hire_date")||"").trim() || null;
  const status = String(formData.get("status")||"active");
  try {
    if (id) {
      await db().update(employees).set({ fullName, phone, email, department, position, salary, hireDate, status }).where(and(eq(employees.id,id), eq(employees.storeId,user.storeId)));
    } else {
      const last = await db().select({id:employees.id}).from(employees).where(eq(employees.storeId,user.storeId));
      const code = `EMP-${String((last.length?Math.max(...last.map(r=>r.id)):0)+1).padStart(4,"0")}`;
      await db().insert(employees).values({ storeId:user.storeId, code, fullName, phone, email, department, position, salary, hireDate, status });
    }
  } catch { return { error: "Could not save employee." }; }
  revalidatePath("/employees"); redirect("/employees");
}

export async function deleteEmployee(formData: FormData) {
  const { user } = await requireUser("employees", true);
  const id = Number(formData.get("id")||0);
  const [att] = await db().select({id:attendance.id}).from(attendance).where(and(eq(attendance.employeeId,id), eq(attendance.storeId,user.storeId))).limit(1);
  if (att) { revalidatePath("/employees"); return; }
  await db().delete(employees).where(and(eq(employees.id,id), eq(employees.storeId,user.storeId)));
  revalidatePath("/employees");
}
