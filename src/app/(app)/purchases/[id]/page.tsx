import { requireUser, fmtMoney, can } from "@/lib/server";
import { db } from "@/lib/db";
import { purchaseOrders, purchaseItems, suppliers, products, users } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { ReceiveButton, CancelPoButton } from "./PurchaseActions";

export const dynamic = "force-dynamic";

export default async function PurchaseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, settings, t } = await requireUser("purchases");
  const id = Number((await params).id);
  const [po] = await db().select({
    id: purchaseOrders.id, number: purchaseOrders.number, status: purchaseOrders.status, orderDate: purchaseOrders.orderDate,
    notes: purchaseOrders.notes, total: purchaseOrders.total, supplierName: suppliers.name, author: users.fullName,
  }).from(purchaseOrders)
    .innerJoin(suppliers, and(eq(purchaseOrders.supplierId, suppliers.id), eq(suppliers.storeId, user.storeId)))
    .leftJoin(users, and(eq(purchaseOrders.userId, users.id), eq(users.storeId, user.storeId)))
    .where(and(eq(purchaseOrders.id, id), eq(purchaseOrders.storeId, user.storeId)));
  if (!po) notFound();
  const items = await db().select({ id: purchaseItems.id, qty: purchaseItems.qty, cost: purchaseItems.cost, lineTotal: purchaseItems.lineTotal, name: products.name, sku: products.sku })
    .from(purchaseItems).innerJoin(products, and(eq(purchaseItems.productId, products.id), eq(products.storeId, user.storeId)))
    .where(and(eq(purchaseItems.poId, id), eq(purchaseItems.storeId, user.storeId)));
  const canWrite = can(user, "purchases", true);
  const badge = po.status==="received"?"badge-ok":po.status==="ordered"?"badge-warn":"badge-bad";
  return <div>
    <PageHeader title={po.number} subtitle={t("purchases")} actions={<div className="flex gap-2 flex-wrap"><Link href="/purchases" className="btn btn-ghost">{t("back")}</Link>{canWrite && po.status==="ordered" && <><ReceiveButton id={po.id} label={t("receive")} /><CancelPoButton id={po.id} label={t("cancel")} /></>}</div>} />
    <div className="grid md:grid-cols-4 gap-4 mb-6">
      <div className="card p-4"><div className="text-sm text-[var(--muted)]">{t("supplier")}</div><div className="font-medium">{po.supplierName}</div></div>
      <div className="card p-4"><div className="text-sm text-[var(--muted)]">{t("date")}</div><div className="font-medium">{po.orderDate}</div></div>
      <div className="card p-4"><div className="text-sm text-[var(--muted)]">{t("status")}</div><div><span className={`badge ${badge}`}>{t(po.status)}</span></div></div>
      <div className="card p-4"><div className="text-sm text-[var(--muted)]">{t("total")}</div><div className="font-medium">{fmtMoney(po.total, settings)}</div></div>
    </div>
    <div className="card mb-4"><div className="table-wrap"><table><thead><tr><th>{t("product")}</th><th>{t("sku")}</th><th className="text-right">{t("qty")}</th><th className="text-right">{t("cost")}</th><th className="text-right">{t("line_total")}</th></tr></thead><tbody>
      {items.map(it => <tr key={it.id}><td>{it.name}</td><td>{it.sku}</td><td className="text-right">{it.qty}</td><td className="text-right">{fmtMoney(it.cost, settings)}</td><td className="text-right">{fmtMoney(it.lineTotal, settings)}</td></tr>)}
    </tbody></table></div></div>
    {po.notes && <div className="card p-4 text-sm"><span className="text-[var(--muted)]">{t("notes")}: </span>{po.notes}</div>}
  </div>;
}
