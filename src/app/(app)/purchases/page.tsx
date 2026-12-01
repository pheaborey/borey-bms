import { requireUser, fmtMoney } from "@/lib/server";
import { db } from "@/lib/db";
import { purchaseOrders, suppliers } from "@/lib/db/schema";
import { and, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default async function PurchasesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { user, settings, t } = await requireUser("purchases");
  const q = (await searchParams).q?.trim().toLowerCase() || "";
  const rows = await db().select({ id: purchaseOrders.id, number: purchaseOrders.number, status: purchaseOrders.status, orderDate: purchaseOrders.orderDate, total: purchaseOrders.total, supplierName: suppliers.name })
    .from(purchaseOrders).innerJoin(suppliers, and(eq(purchaseOrders.supplierId, suppliers.id), eq(suppliers.storeId, user.storeId)))
    .where(eq(purchaseOrders.storeId, user.storeId)).orderBy(desc(purchaseOrders.id)).limit(300);
  const filtered = q ? rows.filter(r => r.number.toLowerCase().includes(q) || (r.supplierName||"").toLowerCase().includes(q) || r.status.includes(q)) : rows;
  const badge = (s:string) => s==="received"?"badge-ok":s==="ordered"?"badge-warn":"badge-bad";
  return <div>
    <PageHeader title={t("purchases")} subtitle={t("purchases_sub")} actions={<Link href="/purchases/new" className="btn btn-primary">{t("create")}</Link>} />
    <div className="card">
      <div className="p-4 border-b border-[var(--border)]"><form><input name="q" defaultValue={q} placeholder={t("search")} className="input max-w-xs" /></form></div>
      <div className="table-wrap"><table><thead><tr><th>{t("number")}</th><th>{t("date")}</th><th>{t("supplier")}</th><th>{t("status")}</th><th className="text-right">{t("total")}</th><th></th></tr></thead><tbody>
        {filtered.map(r => <tr key={r.id}><td className="font-medium">{r.number}</td><td>{r.orderDate}</td><td>{r.supplierName}</td><td><span className={`badge ${badge(r.status)}`}>{t(r.status)}</span></td><td className="text-right">{fmtMoney(r.total, settings)}</td><td className="text-right"><Link href={`/purchases/${r.id}`} className="btn btn-ghost">{t("view")}</Link></td></tr>)}
        {!filtered.length && <tr><td colSpan={6} className="text-center py-8 text-[var(--muted)]">{t("no_results")}</td></tr>}
      </tbody></table></div>
    </div>
  </div>;
}
