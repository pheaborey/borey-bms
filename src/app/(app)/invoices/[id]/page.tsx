import { requireUser, fmtMoney } from "@/lib/server";
import { db } from "@/lib/db";
import { sales, saleItems, customers, users } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { PrintButton } from "@/components/PrintButton";
import { isWebsiteOrder, isWebsiteOrderStatus } from "@/lib/web-orders";

export const dynamic = "force-dynamic";

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, settings, t } = await requireUser("invoices");
  const id = Number((await params).id);
  const [sale] = await db().select({
    id: sales.id, number: sales.number, saleDate: sales.saleDate, subtotal: sales.subtotal, discount: sales.discount,
    taxRate: sales.taxRate, tax: sales.tax, total: sales.total, paid: sales.paid, changeDue: sales.changeDue,
    paymentMethod: sales.paymentMethod, status: sales.status, fulfillmentStatus: sales.fulfillmentStatus, notes: sales.notes,
    customerName: customers.name, customerAddress: customers.address, customerPhone: customers.phone, customerCompany: customers.company,
    seller: users.fullName,
  }).from(sales)
    .leftJoin(customers, and(eq(sales.customerId, customers.id), eq(customers.storeId, user.storeId)))
    .leftJoin(users, and(eq(sales.userId, users.id), eq(users.storeId, user.storeId)))
    .where(and(eq(sales.id, id), eq(sales.storeId, user.storeId)));
  if (!sale) notFound();
  const items = await db().select().from(saleItems).where(and(eq(saleItems.saleId, id), eq(saleItems.storeId, user.storeId)));
  const websiteOrder = isWebsiteOrder(sale.notes);
  const fulfillmentStatus = isWebsiteOrderStatus(sale.fulfillmentStatus) ? sale.fulfillmentStatus : "pending";
  return <div>
    <div className="print:hidden"><PageHeader title={sale.number} subtitle={t("invoice")} actions={<div className="flex gap-2"><Link href="/invoices" className="btn btn-ghost">{t("back")}</Link><PrintButton label={t("print")} /></div>} /></div>
    <div className="card p-6 sm:p-8 print:shadow-none print:border-0">
      <div className="flex flex-col sm:flex-row justify-between gap-6 mb-8">
        <div>
          <div className="text-2xl font-bold">{settings.company_name || "BoreyBMS"}</div>
          {settings.company_address && <div className="text-sm text-[var(--muted)]">{settings.company_address}</div>}
          {settings.company_phone && <div className="text-sm text-[var(--muted)]">{settings.company_phone}</div>}
          {settings.company_email && <div className="text-sm text-[var(--muted)]">{settings.company_email}</div>}
        </div>
        <div className="sm:text-right">
          <div className="text-xl font-semibold">{t("invoice")}</div>
          <div className="text-sm text-[var(--muted)]">{sale.number}</div>
          <div className="text-sm text-[var(--muted)]">{sale.saleDate}</div>
          <div className="mt-2"><span className={`badge ${sale.status==="paid"?"badge-ok":"badge-bad"}`}>{t(sale.status)}</span></div>
          {websiteOrder && <div className="mt-2 text-sm">{t("order_status")}: <span className="font-medium">{t(fulfillmentStatus)}</span></div>}
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-6 mb-8 text-sm">
        <div><div className="text-[var(--muted)] mb-1">{t("bill_to")}</div><div className="font-medium">{sale.customerName || t("walk_in")}</div>{sale.customerCompany && <div>{sale.customerCompany}</div>}{sale.customerAddress && <div>{sale.customerAddress}</div>}{sale.customerPhone && <div>{sale.customerPhone}</div>}</div>
        <div className="sm:text-right"><div className="text-[var(--muted)] mb-1">{t("seller")}</div><div className="font-medium">{sale.seller || "—"}</div><div className="text-[var(--muted)] mt-2">{t("payment_method")}: {t(sale.paymentMethod)}</div></div>
      </div>
      <div className="table-wrap mb-6"><table><thead><tr><th>{t("item")}</th><th className="text-right">{t("qty")}</th><th className="text-right">{t("price")}</th><th className="text-right">{t("line_total")}</th></tr></thead><tbody>
        {items.map(it => <tr key={it.id}><td>{it.name}</td><td className="text-right">{it.qty}</td><td className="text-right">{fmtMoney(it.price, settings)}</td><td className="text-right">{fmtMoney(it.lineTotal, settings)}</td></tr>)}
      </tbody></table></div>
      <div className="flex justify-end"><div className="w-full sm:w-72 space-y-2 text-sm">
        <div className="flex justify-between"><span className="text-[var(--muted)]">{t("subtotal")}</span><span>{fmtMoney(sale.subtotal, settings)}</span></div>
        <div className="flex justify-between"><span className="text-[var(--muted)]">{t("discount")}</span><span>-{fmtMoney(sale.discount, settings)}</span></div>
        <div className="flex justify-between"><span className="text-[var(--muted)]">{t("tax")} ({sale.taxRate}%)</span><span>{fmtMoney(sale.tax, settings)}</span></div>
        <div className="flex justify-between border-t border-[var(--border)] pt-2 text-base font-semibold"><span>{t("total")}</span><span>{fmtMoney(sale.total, settings)}</span></div>
        <div className="flex justify-between"><span className="text-[var(--muted)]">{t("paid")}</span><span>{fmtMoney(sale.paid, settings)}</span></div>
        <div className="flex justify-between"><span className="text-[var(--muted)]">{t("change")}</span><span>{fmtMoney(sale.changeDue, settings)}</span></div>
      </div></div>
      {sale.notes && <div className="mt-6 text-sm text-[var(--muted)]"><span className="font-medium text-[var(--fg)]">{t("notes")}: </span>{sale.notes}</div>}
    </div>
  </div>;
}
