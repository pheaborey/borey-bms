import { requireUser } from "@/lib/server";
import { db } from "@/lib/db";
import { categories } from "@/lib/db/schema";
import { eq, ilike, or } from "drizzle-orm";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { deleteCategory } from "./actions";

export const dynamic = "force-dynamic";

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { user, t } = await requireUser("categories");
  const q = (await searchParams).q?.trim() || "";
  const rows = await db().select().from(categories).where(eq(categories.storeId, user.storeId));
  const filtered = q ? rows.filter(r => r.name.toLowerCase().includes(q.toLowerCase())) : rows;
  return <div>
    <PageHeader title={t("categories")} actions={<Link href="/categories/new" className="btn btn-primary">{t("create")}</Link>} />
    <div className="card">
      <div className="p-4 border-b border-[var(--border)]"><form><input name="q" defaultValue={q} placeholder={t("search")} className="input max-w-xs" /></form></div>
      <div className="table-wrap"><table><thead><tr><th>{t("name")}</th><th>{t("description")}</th><th></th></tr></thead><tbody>
        {filtered.map(r => <tr key={r.id}><td className="font-medium">{r.name}</td><td>{r.description}</td><td className="text-right"><div className="flex justify-end gap-2">
          <Link href={`/categories/${r.id}/edit`} className="btn btn-ghost">{t("edit")}</Link>
          <form action={deleteCategory}><input type="hidden" name="id" value={r.id} /><button className="btn btn-ghost text-[var(--danger)]">{t("delete")}</button></form>
        </div></td></tr>)}
        {!filtered.length && <tr><td colSpan={3} className="text-center py-8 text-[var(--muted)]">{t("no_results")}</td></tr>}
      </tbody></table></div>
    </div>
  </div>;
}
