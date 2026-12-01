import { requireUser } from "@/lib/server";
import { PageHeader } from "@/components/PageHeader";
import { UserForm } from "../UserForm";

export const dynamic = "force-dynamic";

export default async function NewUserPage() {
  const { t } = await requireUser("users", true);
  const labels = { full_name:t("full_name"), username:t("username"), email:t("email"), role:t("role"), password:t("password"), active:t("active"), save:t("save"), leave_blank:t("leave_blank_keep"), admin:t("admin"), manager:t("manager"), cashier:t("cashier"), staff:t("staff") };
  return <div><PageHeader title={t("new_user")} /><UserForm values={{fullName:"",username:"",email:"",role:"cashier",active:true}} labels={labels} /></div>;
}
