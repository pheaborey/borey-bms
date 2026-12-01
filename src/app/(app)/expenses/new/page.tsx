import { requireUser } from "@/lib/server"; import { PageHeader } from "@/components/PageHeader"; import { ExpenseForm } from "../ExpenseForm";
export const dynamic="force-dynamic";
export default async function NewExpense(){ const {t}=await requireUser("expenses",true); return <div><PageHeader title={t("new_record",{name:t("expense")})}/><ExpenseForm/></div>; }
