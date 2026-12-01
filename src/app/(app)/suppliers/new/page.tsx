import { requireUser } from "@/lib/server"; import { PageHeader } from "@/components/PageHeader"; import { SupplierForm } from "../SupplierForm";
export const dynamic="force-dynamic";
export default async function NewSupplier(){ const {t}=await requireUser("suppliers",true); return <div><PageHeader title={t("new_record",{name:t("supplier")})}/><SupplierForm/></div>; }
