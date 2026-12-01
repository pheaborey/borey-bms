import { requireUser } from "@/lib/server";
import { PageHeader } from "@/components/PageHeader";
import { EmployeeForm } from "../EmployeeForm";

export const dynamic = "force-dynamic";

export default async function NewEmployeePage() {
  const { t } = await requireUser("employees", true);
  const labels = { full_name:t("full_name"), phone:t("phone"), email:t("email"), department:t("department"), position:t("position"), salary:t("salary"), hire_date:t("hire_date"), status:t("status"), active:t("active"), inactive:t("inactive"), save:t("save") };
  return <div><PageHeader title={t("new_employee")} /><EmployeeForm values={{fullName:"",phone:"",email:"",department:"",position:"",salary:0,hireDate:"",status:"active"}} labels={labels} /></div>;
}
