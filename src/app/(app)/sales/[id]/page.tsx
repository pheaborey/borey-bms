import { requireUser, fmtMoney, can } from "@/lib/server";
import { db } from "@/lib/db";
import { sales as salesTable, saleItems, customers, users } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { VoidSaleButton } from "../VoidSaleButton";
import { WebsiteOrderStatusForm } from "../WebsiteOrderStatusForm";
import { isWebsiteOrder, isWebsiteOrderStatus, WEBSITE_ORDER_STATUSES } from "@/lib/web-orders";

export const dynamic = "force-dynamic";

export default async function SaleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, settings, t } = await requireUser("sales");
  const id = Number((await params).id);
  const [sale] = await db().select({
    id: salesTable.id, number: salesTable.number, saleDate: salesTable.saleDate, subtotal: salesTable.subtotal, discount: salesTable.discount,
    taxRate: salesTable.taxRate, tax: salesTable.tax, total: salesTable.total, paid: salesTable.paid, changeDue: salesTable.changeDue,
    paymentMethod: salesTable.paymentMethod, status: salesTable.status, fulfillmentStatus: salesTable.fulfillmentStatus, notes: salesTable.notes,
    customerName: customers.name, seller: users.fullName,
  }).from(salesTable)
    .leftJoin(customers, and(eq(salesTable.customerId, customers.id), eq(customers.storeId, user.storeId)))
    .leftJoin(users, and(eq(salesTable.userId, users.id), eq(users.storeId, user.storeId)))
    .where(and(eq(salesTable.id, id), eq(salesTable.storeId, user.storeId)));
  if (!sale) notFound();
  const items = await db().select().from(saleItems).where(and(eq(saleItems.saleId, id), eq(saleItems.storeId, user.storeId)));
  const websiteOrder = isWebsiteOrder(sale.notes);
  const canVoid = can(user, "sales", true) && sale.status === "paid" && !websiteOrder;
  const fulfillmentStatus = isWebsiteOrderStatus(sale.fulfillmentStatus)
    ? sale.fulfillmentStatus
    : "pending";
  const canUpdateOrderStatus = can(user, "sales", true) && fulfillmentStatus !== "completed" && fulfillmentStatus !== "cancelled";
  return <div>
    <PageHeader title={sale.number} subtitle={t("sales")} actions={<div className="flex gap-2 flex-wrap"><Link href="/sales" className="btn btn-ghost">{t("back")}</Link><Link href={`/invoices/${sale.id}`} className="btn btn-ghost">{t("invoice")}</Link>{canVoid && <VoidSaleButton id={sale.id} label={t("void")} />}</div>} />
    <div className="grid md:grid-cols-3 gap-4 mb-6">
      <div className="card p-4"><div className="text-sm text-[var(--muted)]">{t("customer")}</div><div className="font-medium">{sale.customerName||t("walk_in")}</div></div>
      <div className="card p-4"><div className="text-sm text-[var(--muted)]">{t("seller")}</div><div className="font-medium">{sale.seller||"—"}</div></div>
      <div className="card p-4"><div className="text-sm text-[var(--muted)]">{t("sale_status")}</div><div><span className={`badge ${sale.status==="paid"?"badge-ok":"badge-bad"}`}>{t(sale.status)}</span></div></div>
    </div>
    {websiteOrder && <div className="card p-4 mb-6">
      <div className="mb-3">
        <div className="font-medium">{t("order_status")}</div>
        <p className="text-sm text-[var(--muted)]">{t("order_status_hint")}</p>
      </div>
      {canUpdateOrderStatus
        ? <WebsiteOrderStatusForm id={sale.id} status={fulfillmentStatus} statuses={WEBSITE_ORDER_STATUSES} labels={WEBSITE_ORDER_STATUSES.map(status => t(status))} saveLabel={t("save")} />
        : <span className={`badge ${fulfillmentStatus === "completed" ? "badge-ok" : fulfillmentStatus === "cancelled" ? "badge-bad" : "badge-warn"}`}>{t(fulfillmentStatus)}</span>}
    </div>}
    <div className="card mb-6"><div className="table-wrap"><table><thead><tr><th>{t("item")}</th><th className="text-right">{t("qty")}</th><th className="text-right">{t("price")}</th><th className="text-right">{t("line_total")}</th></tr></thead><tbody>
      {items.map(it => <tr key={it.id}><td>{it.name}</td><td className="text-right">{it.qty}</td><td className="text-right">{fmtMoney(it.price, settings)}</td><td className="text-right">{fmtMoney(it.lineTotal, settings)}</td></tr>)}
    </tbody></table></div></div>
    <div className="card p-4 sm:p-6 max-w-md ml-auto space-y-2 text-sm">
      <div className="flex justify-between"><span className="text-[var(--muted)]">{t("subtotal")}</span><span>{fmtMoney(sale.subtotal, settings)}</span></div>
      <div className="flex justify-between"><span className="text-[var(--muted)]">{t("discount")}</span><span>-{fmtMoney(sale.discount, settings)}</span></div>
      <div className="flex justify-between"><span className="text-[var(--muted)]">{t("tax")}</span><span>{fmtMoney(sale.tax, settings)}</span></div>
      <div className="flex justify-between border-t border-[var(--border)] pt-2 font-semibold text-base"><span>{t("total")}</span><span>{fmtMoney(sale.total, settings)}</span></div>
      <div className="flex justify-between"><span className="text-[var(--muted)]">{t("paid")} ({t(sale.paymentMethod)})</span><span>{fmtMoney(sale.paid, settings)}</span></div>
      <div className="flex justify-between"><span className="text-[var(--muted)]">{t("change")}</span><span>{fmtMoney(sale.changeDue, settings)}</span></div>
    </div>
  </div>;
}
