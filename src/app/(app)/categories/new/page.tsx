import { requireUser } from "@/lib/server";
import { PageHeader } from "@/components/PageHeader";
import { CategoryForm } from "../CategoryForm";
export const dynamic = "force-dynamic";
export default async function NewCategory() {
  const { t } = await requireUser("categories", true);
  return <div><PageHeader title={t("new_record", { name: t("category") })} /><CategoryForm /></div>;
}
