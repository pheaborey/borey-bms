import { requireUser } from "@/lib/server"; import { db } from "@/lib/db"; import { expenses } from "@/lib/db/schema"; import { eq, desc } from "drizzle-orm";
import Link from "next/link"; import { PageHeader } from "@/components/PageHeader"; import { deleteExpense } from "./actions"; import { formatMoney } from "@/lib/format";
export const dynamic="force-dynamic";
export default async function ExpensesPage(){
  const {user,settings,t}=await requireUser("expenses");
  const rows = await db().select().from(expenses).where(eq(expenses.storeId,user.storeId)).orderBy(desc(expenses.expenseDate), desc(expenses.id));
  const money=(v:number)=>formatMoney(v,settings.currency||"USD");
  return <div><PageHeader title={t("expenses")} actions={<Link href="/expenses/new" className="btn btn-primary">{t("create")}</Link>}/>
  <div className="card"><div className="table-wrap"><table><thead><tr><th>{t("date")}</th><th>{t("category")}</th><th className="text-right">{t("amount")}</th><th>{t("note")}</th><th></th></tr></thead><tbody>
    {rows.map(r=><tr key={r.id}><td>{r.expenseDate}</td><td><span className="badge">{t(r.category)}</span></td><td className="text-right">{money(Number(r.amount))}</td><td>{r.note}</td><td><div className="flex justify-end gap-2"><Link href={`/expenses/${r.id}/edit`} className="btn btn-ghost">{t("edit")}</Link><form action={deleteExpense}><input type="hidden" name="id" value={r.id}/><button className="btn btn-ghost text-[var(--danger)]">{t("delete")}</button></form></div></td></tr>)}
    {!rows.length && <tr><td colSpan={5} className="text-center py-8 text-[var(--muted)]">{t("no_results")}</td></tr>}
  </tbody></table></div></div></div>;
}
