import { requireUser } from "@/lib/server";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { deleteUser } from "./actions";

export const dynamic = "force-dynamic";

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { user, t } = await requireUser("users");
  const q = (await searchParams).q?.trim().toLowerCase() || "";
  const rows = await db().select().from(users).where(eq(users.storeId, user.storeId)).orderBy(users.id);
  const filtered = q ? rows.filter(r => [r.username,r.fullName,r.email||"",r.role].some(v=>v.toLowerCase().includes(q))) : rows;
  return <div>
    <PageHeader title={t("users")} actions={<Link href="/users/new" className="btn btn-primary">{t("create")}</Link>} />
    <div className="card">
      <div className="p-4 border-b border-[var(--border)]"><form><input name="q" defaultValue={q} placeholder={t("search")} className="input max-w-xs" /></form></div>
      <div className="table-wrap"><table><thead><tr><th>{t("username")}</th><th>{t("full_name")}</th><th>{t("role")}</th><th>{t("email")}</th><th>{t("status")}</th><th></th></tr></thead><tbody>
        {filtered.map(r => <tr key={r.id}><td className="font-medium">{r.username}</td><td>{r.fullName}</td><td><span className="badge">{t(r.role)}</span></td><td>{r.email||"—"}</td><td><span className={`badge ${r.active?"badge-ok":"badge-bad"}`}>{r.active?t("active"):t("inactive")}</span></td><td className="text-right"><div className="flex justify-end gap-2"><Link href={`/users/${r.id}/edit`} className="btn btn-ghost">{t("edit")}</Link>{r.id !== user.id && <form action={deleteUser}><input type="hidden" name="id" value={r.id}/><button className="btn btn-ghost text-[var(--danger)]">{t("delete")}</button></form>}</div></td></tr>)}
        {!filtered.length && <tr><td colSpan={6} className="text-center py-8 text-[var(--muted)]">{t("no_results")}</td></tr>}
      </tbody></table></div>
    </div>
  </div>;
}
