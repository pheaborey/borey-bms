import Link from "next/link";
import { and, desc, eq, inArray } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { saleItems, sales } from "@/lib/db/schema";
import { formatMoney } from "@/lib/format";
import { getStorefrontCustomer, getStorefrontStore } from "@/lib/storefront";
import { logoutStorefrontAccount } from "../account/actions";
import { isWebsiteOrder } from "@/lib/web-orders";
import { t, type Lang } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function StorefrontAccountPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const shop = await getStorefrontStore(storeId);
  if (!shop) notFound();
  const customer = await getStorefrontCustomer(storeId);
  if (!customer) redirect(`/shop/${encodeURIComponent(storeId)}/login`);

  const orders = await db().select({
    id: sales.id,
    number: sales.number,
    date: sales.saleDate,
    status: sales.status,
    fulfillmentStatus: sales.fulfillmentStatus,
    total: sales.total,
    notes: sales.notes,
  }).from(sales).where(and(
    eq(sales.storeId, storeId),
    eq(sales.customerId, customer.id),
  )).orderBy(desc(sales.id)).limit(50);
  const items = orders.length
    ? await db().select({
      saleId: saleItems.saleId,
      name: saleItems.name,
      qty: saleItems.qty,
      price: saleItems.price,
    }).from(saleItems).where(and(
      eq(saleItems.storeId, storeId),
      inArray(saleItems.saleId, orders.map(order => order.id)),
    ))
    : [];
  const itemsByOrder = new Map<number, typeof items>();
  for (const item of items) itemsByOrder.set(item.saleId, [...(itemsByOrder.get(item.saleId) || []), item]);
  const lang = (shop.settings.language || "en") as Lang;

  return <main className="min-h-screen bg-[#f7f8f6]">
    <header className="border-b border-[#e5e9e4] bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link href={`/shop/${encodeURIComponent(storeId)}`} className="font-semibold text-[#183f33]">{shop.settings.company_name || shop.store.name}</Link>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-[#68776f] sm:inline">{customer.name}</span>
          <form action={logoutStorefrontAccount.bind(null, storeId)}><button className="rounded-full px-3 py-2 text-sm font-medium text-[#52645a] hover:bg-[#f1f4f1]">Sign out</button></form>
        </div>
      </div>
    </header>
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <Link href={`/shop/${encodeURIComponent(storeId)}`} className="text-sm font-medium text-[#1b5e4b]">← Continue shopping</Link>
      <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#718078]">Customer account</p><h1 className="mt-2 text-3xl font-semibold">Your orders</h1></div>
        <div className="text-sm text-[#68776f]">{customer.email}</div>
      </div>
      <section className="mt-7 space-y-4">
        {orders.map(order => <article key={order.id} className="rounded-2xl border border-[#e3e8e2] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#edf0ec] pb-4">
            <div><p className="text-xs font-medium uppercase tracking-wide text-[#718078]">{order.date}</p><h2 className="mt-1 font-semibold text-[#183f33]">{order.number}</h2></div>
            <div className="text-right">
              {isWebsiteOrder(order.notes)
                ? <span className={`badge ${order.fulfillmentStatus === "completed" ? "badge-ok" : order.fulfillmentStatus === "cancelled" ? "badge-bad" : "badge-warn"}`}>{t(lang, order.fulfillmentStatus)}</span>
                : <span className={`badge ${order.status === "paid" ? "badge-ok" : "badge-bad"}`}>{order.status}</span>}
              <p className="mt-2 font-semibold">{formatMoney(Number(order.total), shop.settings.currency || "USD")}</p>
            </div>
          </div>
          <div className="mt-4 space-y-2 text-sm">
            {(itemsByOrder.get(order.id) || []).map((item, index) => <div key={`${order.id}-${index}`} className="flex justify-between gap-4"><span className="text-[#52645a]">{item.name} <span className="text-[#849088]">× {item.qty}</span></span><span>{formatMoney(Number(item.price) * Number(item.qty), shop.settings.currency || "USD")}</span></div>)}
          </div>
          {order.notes && <p className="mt-4 whitespace-pre-line border-t border-[#edf0ec] pt-3 text-xs leading-5 text-[#718078]">{order.notes}</p>}
        </article>)}
        {!orders.length && <div className="rounded-2xl border border-dashed border-[#d9e1d9] bg-white px-6 py-16 text-center">
          <h2 className="text-lg font-semibold">No orders yet</h2><p className="mt-2 text-sm text-[#718078]">Your orders will appear here after checkout.</p>
          <Link href={`/shop/${encodeURIComponent(storeId)}#collection`} className="btn btn-primary mt-5">Browse products</Link>
        </div>}
      </section>
    </div>
  </main>;
}
