import { requireUser, fmtMoney } from "@/lib/server";
import { db } from "@/lib/db";
import { sales, customers } from "@/lib/db/schema";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { isWebsiteOrder, isWebsiteOrderStatus } from "@/lib/web-orders";

export const dynamic = "force-dynamic";

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { user, settings, t } = await requireUser("invoices");
  const q = (await searchParams).q?.trim() || "";
  const rows = await db().select({
    id: sales.id, number: sales.number, saleDate: sales.saleDate, total: sales.total,
    status: sales.status, fulfillmentStatus: sales.fulfillmentStatus, notes: sales.notes,
    paymentMethod: sales.paymentMethod, customerName: customers.name,
  }).from(sales).leftJoin(customers, and(eq(sales.customerId, customers.id), eq(customers.storeId, user.storeId)))
    .where(eq(sales.storeId, user.storeId)).orderBy(desc(sales.id)).limit(300);
  const filtered = q ? rows.filter(r => r.number.toLowerCase().includes(q.toLowerCase()) || (r.customerName||"").toLowerCase().includes(q.toLowerCase())) : rows;
  return <div>
    <PageHeader title={t("invoices")} subtitle={t("invoices_sub")} />
    <div className="card">
      <div className="p-4 border-b border-[var(--border)]"><form><input name="q" defaultValue={q} placeholder={t("search")} className="input max-w-xs" /></form></div>
      <div className="table-wrap"><table><thead><tr>
        <th>{t("number")}</th><th>{t("date")}</th><th>{t("customer")}</th><th>{t("payment")}</th><th>{t("status")}</th><th className="text-right">{t("total")}</th><th></th>
      </tr></thead><tbody>
        {filtered.map(r => <tr key={r.id}>
          <td className="font-medium">{r.number}</td><td>{r.saleDate}</td><td>{r.customerName||"—"}</td><td>{t(r.paymentMethod)}</td>
          <td>{isWebsiteOrder(r.notes)
            ? <div className="flex flex-col items-start gap-1">
              <span className={`badge ${r.fulfillmentStatus === "completed" ? "badge-ok" : r.fulfillmentStatus === "cancelled" ? "badge-bad" : "badge-warn"}`}>{t(isWebsiteOrderStatus(r.fulfillmentStatus) ? r.fulfillmentStatus : "pending")}</span>
              <span className="text-xs text-[var(--muted)]">{t("sale_status")}: {t(r.status)}</span>
            </div>
            : <span className={`badge ${r.status==="paid"?"badge-ok":"badge-bad"}`}>{t(r.status)}</span>}
          </td>
          <td className="text-right">{fmtMoney(r.total, settings)}</td>
          <td className="text-right"><Link href={`/invoices/${r.id}`} className="btn btn-ghost">{t("view")}</Link></td>
        </tr>)}
        {!filtered.length && <tr><td colSpan={7} className="text-center py-8 text-[var(--muted)]">{t("no_results")}</td></tr>}
      </tbody></table></div>
    </div>
  </div>;
}
