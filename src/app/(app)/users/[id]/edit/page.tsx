import { requireUser } from "@/lib/server";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { UserForm } from "../../UserForm";

export const dynamic = "force-dynamic";

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, t } = await requireUser("users", true);
  const id = Number((await params).id);
  const [row] = await db().select().from(users).where(and(eq(users.id,id), eq(users.storeId,user.storeId)));
  if (!row) notFound();
  const labels = { full_name:t("full_name"), username:t("username"), email:t("email"), role:t("role"), password:t("password"), active:t("active"), save:t("save"), leave_blank:t("leave_blank_keep"), admin:t("admin"), manager:t("manager"), cashier:t("cashier"), staff:t("staff") };
  return <div><PageHeader title={t("edit_user")} /><UserForm values={{id:row.id, fullName:row.fullName, username:row.username, email:row.email||"", role:row.role, active:row.active}} labels={labels} /></div>;
}
