import { requireUser } from "@/lib/server";
import { db } from "@/lib/db";
import { categories } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { CategoryForm } from "../../CategoryForm";
export const dynamic = "force-dynamic";
export default async function EditCategory({ params }: { params: Promise<{ id: string }> }) {
  const { user, t } = await requireUser("categories", true);
  const id = Number((await params).id);
  const [row] = await db().select().from(categories).where(and(eq(categories.id, id), eq(categories.storeId, user.storeId)));
  if (!row) notFound();
  return <div><PageHeader title={t("edit_record", { name: t("category") })} /><CategoryForm initial={row} /></div>;
}
