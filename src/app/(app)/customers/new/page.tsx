import { requireUser } from "@/lib/server"; import { PageHeader } from "@/components/PageHeader"; import { CustomerForm } from "../CustomerForm";
export const dynamic="force-dynamic";
export default async function NewCustomer(){ const {t}=await requireUser("customers",true); return <div><PageHeader title={t("new_record",{name:t("customer")})}/><CustomerForm/></div>; }
