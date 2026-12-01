import { requireUser, fmtMoney } from "@/lib/server";
import { db } from "@/lib/db";
import { sales as salesTable, customers, users } from "@/lib/db/schema";
import { and, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { isWebsiteOrder } from "@/lib/web-orders";

export const dynamic = "force-dynamic";

export default async function SalesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { user, settings, t } = await requireUser("sales");
  const q = (await searchParams).q?.trim().toLowerCase() || "";
  const rows = await db().select({
    id: salesTable.id, number: salesTable.number, saleDate: salesTable.saleDate, total: salesTable.total,
    status: salesTable.status, fulfillmentStatus: salesTable.fulfillmentStatus, notes: salesTable.notes,
    paymentMethod: salesTable.paymentMethod, customerName: customers.name, seller: users.fullName,
  }).from(salesTable)
    .leftJoin(customers, and(eq(salesTable.customerId, customers.id), eq(customers.storeId, user.storeId)))
    .leftJoin(users, and(eq(salesTable.userId, users.id), eq(users.storeId, user.storeId)))
    .where(eq(salesTable.storeId, user.storeId)).orderBy(desc(salesTable.saleDate), desc(salesTable.id)).limit(300);
  const filtered = q ? rows.filter(r => r.number.toLowerCase().includes(q) || (r.customerName||"").toLowerCase().includes(q) || r.paymentMethod.toLowerCase().includes(q)) : rows;
  return <div>
    <PageHeader title={t("sales")} subtitle={t("sales_sub")} />
    <div className="card">
      <div className="p-4 border-b border-[var(--border)]"><form><input name="q" defaultValue={q} placeholder={t("search")} className="input max-w-xs" /></form></div>
      <div className="table-wrap"><table><thead><tr>
        <th>{t("number")}</th><th>{t("date")}</th><th>{t("customer")}</th><th>{t("seller")}</th><th>{t("payment")}</th><th>{t("status")}</th><th className="text-right">{t("total")}</th><th></th>
      </tr></thead><tbody>
        {filtered.map(r => <tr key={r.id}>
          <td className="font-medium">{r.number}</td><td>{r.saleDate}</td><td>{r.customerName||"—"}</td><td>{r.seller||"—"}</td><td>{t(r.paymentMethod)}</td>
          <td>{isWebsiteOrder(r.notes)
            ? <div className="flex flex-col items-start gap-1">
              <span className={`badge ${r.fulfillmentStatus === "completed" ? "badge-ok" : r.fulfillmentStatus === "cancelled" ? "badge-bad" : "badge-warn"}`}>{t(r.fulfillmentStatus)}</span>
              <span className="text-xs text-[var(--muted)]">{t("sale_status")}: {t(r.status)}</span>
            </div>
            : <span className={`badge ${r.status==="paid"?"badge-ok":"badge-bad"}`}>{t(r.status)}</span>}
          </td>
          <td className="text-right">{fmtMoney(r.total, settings)}</td>
          <td className="text-right"><Link href={`/sales/${r.id}`} className="btn btn-ghost">{t("view")}</Link></td>
        </tr>)}
        {!filtered.length && <tr><td colSpan={8} className="text-center py-8 text-[var(--muted)]">{t("no_results")}</td></tr>}
      </tbody></table></div>
    </div>
  </div>;
}
