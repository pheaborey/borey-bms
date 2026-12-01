import { requireUser } from "@/lib/server";
import { db } from "@/lib/db";
import { employees } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { EmployeeForm } from "../../EmployeeForm";

export const dynamic = "force-dynamic";

export default async function EditEmployeePage({ params }: { params: Promise<{ id: string }> }) {
  const { user, t } = await requireUser("employees", true);
  const id = Number((await params).id);
  const [row] = await db().select().from(employees).where(and(eq(employees.id,id), eq(employees.storeId,user.storeId)));
  if (!row) notFound();
  const labels = { full_name:t("full_name"), phone:t("phone"), email:t("email"), department:t("department"), position:t("position"), salary:t("salary"), hire_date:t("hire_date"), status:t("status"), active:t("active"), inactive:t("inactive"), save:t("save") };
  return <div><PageHeader title={t("edit_employee")} /><EmployeeForm values={{id:row.id, fullName:row.fullName, phone:row.phone||"", email:row.email||"", department:row.department||"", position:row.position||"", salary:Number(row.salary), hireDate:row.hireDate||"", status:row.status}} labels={labels} /></div>;
}
