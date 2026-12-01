import { requireUser } from "@/lib/server";
import { db } from "@/lib/db";
import { employees } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { deleteEmployee } from "./actions";

export const dynamic = "force-dynamic";

export default async function EmployeesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { user, t } = await requireUser("employees");
  const q = (await searchParams).q?.trim().toLowerCase() || "";
  const rows = await db().select().from(employees).where(eq(employees.storeId, user.storeId)).orderBy(employees.id);
  const filtered = q ? rows.filter(r => [r.code,r.fullName,r.phone||"",r.email||"",r.department||"",r.position||""].some(v=>v.toLowerCase().includes(q))) : rows;
  return <div>
    <PageHeader title={t("employees")} actions={<Link href="/employees/new" className="btn btn-primary">{t("create")}</Link>} />
    <div className="card">
      <div className="p-4 border-b border-[var(--border)]"><form><input name="q" defaultValue={q} placeholder={t("search")} className="input max-w-xs" /></form></div>
      <div className="table-wrap"><table><thead><tr><th>{t("code")}</th><th>{t("full_name")}</th><th>{t("department")}</th><th>{t("position")}</th><th>{t("phone")}</th><th>{t("status")}</th><th></th></tr></thead><tbody>
        {filtered.map(r => <tr key={r.id}><td className="font-medium">{r.code}</td><td>{r.fullName}</td><td>{r.department||"—"}</td><td>{r.position||"—"}</td><td>{r.phone||"—"}</td><td><span className={`badge ${r.status==="active"?"badge-ok":"badge-bad"}`}>{t(r.status)}</span></td><td className="text-right"><div className="flex justify-end gap-2"><Link href={`/employees/${r.id}/edit`} className="btn btn-ghost">{t("edit")}</Link><form action={deleteEmployee}><input type="hidden" name="id" value={r.id}/><button className="btn btn-ghost text-[var(--danger)]">{t("delete")}</button></form></div></td></tr>)}
        {!filtered.length && <tr><td colSpan={7} className="text-center py-8 text-[var(--muted)]">{t("no_results")}</td></tr>}
      </tbody></table></div>
    </div>
  </div>;
}
