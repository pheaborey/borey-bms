import { requireUser } from "@/lib/server"; import { db } from "@/lib/db"; import { customers } from "@/lib/db/schema"; import { eq } from "drizzle-orm";
import Link from "next/link"; import { PageHeader } from "@/components/PageHeader"; import { deleteCustomer } from "./actions";
export const dynamic = "force-dynamic";
export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { user, t } = await requireUser("customers");
  const q = ((await searchParams).q||"").toLowerCase();
  const rows = (await db().select().from(customers).where(eq(customers.storeId,user.storeId))).filter(r => !q || [r.code,r.name,r.phone,r.email,r.company].some(v=>String(v||"").toLowerCase().includes(q)));
  return <div>
    <PageHeader title={t("customers")} actions={<Link href="/customers/new" className="btn btn-primary">{t("create")}</Link>} />
    <div className="card"><div className="p-4 border-b border-[var(--border)]"><form><input name="q" defaultValue={q} placeholder={t("search")} className="input max-w-xs"/></form></div>
    <div className="table-wrap"><table><thead><tr><th>{t("code")}</th><th>{t("name")}</th><th>{t("company")}</th><th>{t("phone")}</th><th>{t("email")}</th><th></th></tr></thead><tbody>
      {rows.map(r=><tr key={r.id}><td>{r.code}</td><td className="font-medium">{r.name}</td><td>{r.company}</td><td>{r.phone}</td><td>{r.email}</td><td><div className="flex justify-end gap-2"><Link href={`/customers/${r.id}/edit`} className="btn btn-ghost">{t("edit")}</Link><form action={deleteCustomer}><input type="hidden" name="id" value={r.id}/><button className="btn btn-ghost text-[var(--danger)]">{t("delete")}</button></form></div></td></tr>)}
      {!rows.length && <tr><td colSpan={6} className="text-center py-8 text-[var(--muted)]">{t("no_results")}</td></tr>}
    </tbody></table></div></div>
  </div>;
}
