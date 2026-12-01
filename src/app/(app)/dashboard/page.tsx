import { requireUser } from "@/lib/server";
import { db } from "@/lib/db";
import { sales, expenses, products, purchaseOrders, attendance, customers } from "@/lib/db/schema";
import { and, eq, gte, sql, desc } from "drizzle-orm";
import { PageHeader } from "@/components/PageHeader";
import { formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { user, settings, lang, t } = await requireUser("dashboard");
  const storeId = user.storeId;
  const today = new Date().toISOString().slice(0,10);
  const monthStart = today.slice(0,7) + "-01";

  const [todayRow] = await db().select({ total: sql<number>`coalesce(sum(${sales.total}),0)`, tickets: sql<number>`count(*)` })
    .from(sales).where(and(eq(sales.storeId, storeId), eq(sales.status, "paid"), eq(sales.saleDate, today)));
  const [monthSales] = await db().select({ total: sql<number>`coalesce(sum(${sales.total}),0)` })
    .from(sales).where(and(eq(sales.storeId, storeId), eq(sales.status, "paid"), gte(sales.saleDate, monthStart)));
  const [monthExp] = await db().select({ total: sql<number>`coalesce(sum(${expenses.amount}),0)` })
    .from(expenses).where(and(eq(expenses.storeId, storeId), gte(expenses.expenseDate, monthStart)));
  const [lowCount] = await db().select({ c: sql<number>`count(*)` })
    .from(products).where(and(eq(products.storeId, storeId), eq(products.active, true), sql`${products.stock} <= ${products.reorderLevel}`));
  const [inv] = await db().select({ total: sql<number>`coalesce(sum(${products.stock} * ${products.cost}),0)` })
    .from(products).where(and(eq(products.storeId, storeId), eq(products.active, true)));
  const [openOrders] = await db().select({ c: sql<number>`count(*)` })
    .from(purchaseOrders).where(and(eq(purchaseOrders.storeId, storeId), eq(purchaseOrders.status, "ordered")));
  const [present] = await db().select({ c: sql<number>`count(*)` })
    .from(attendance).where(and(eq(attendance.storeId, storeId), eq(attendance.workDate, today), sql`${attendance.status} in ('present','late')`));
  const [custCount] = await db().select({ c: sql<number>`count(*)` }).from(customers).where(eq(customers.storeId, storeId));

  const recent = await db().select().from(sales).where(eq(sales.storeId, storeId)).orderBy(desc(sales.id)).limit(8);
  const low = await db().select().from(products).where(and(eq(products.storeId, storeId), eq(products.active, true), sql`${products.stock} <= ${products.reorderLevel}`)).orderBy(products.stock).limit(6);

  const money = (v: number) => formatMoney(v, settings.currency || "USD");

  return <div>
    <PageHeader title={t("dashboard")} subtitle={t("dashboard_sub")} />
    <div className="kpi-grid mb-6">
      <div className="kpi"><span>{t("today_sales")}</span><strong>{money(Number(todayRow?.total||0))}</strong><em>{Number(todayRow?.tickets||0)} {t("tickets_today")}</em></div>
      <div className="kpi"><span>{t("month_sales")}</span><strong>{money(Number(monthSales?.total||0))}</strong><em>{t("revenue")}</em></div>
      <div className="kpi"><span>{t("month_expenses")}</span><strong>{money(Number(monthExp?.total||0))}</strong><em>{t("expense_total")}</em></div>
      <div className="kpi"><span>{t("low_stock")}</span><strong>{Number(lowCount?.c||0)}</strong><em>{t("products")}</em></div>
    </div>
    <div className="kpi-grid mb-6">
      <div className="kpi"><span>{t("inventory_value")}</span><strong>{money(Number(inv?.total||0))}</strong></div>
      <div className="kpi"><span>{t("open_orders")}</span><strong>{Number(openOrders?.c||0)}</strong></div>
      <div className="kpi"><span>{t("present_today")}</span><strong>{Number(present?.c||0)}</strong></div>
      <div className="kpi"><span>{t("customers_count")}</span><strong>{Number(custCount?.c||0)}</strong></div>
    </div>
    <div className="grid lg:grid-cols-2 gap-6">
      <div className="card p-5">
        <h2 className="font-semibold mb-4">{t("recent_sales")}</h2>
        <div className="table-wrap">
          <table><thead><tr><th>{t("number")}</th><th>{t("date")}</th><th>{t("status")}</th><th className="text-right">{t("total")}</th></tr></thead>
          <tbody>
            {recent.map(r => <tr key={r.id}><td>{r.number}</td><td>{r.saleDate}</td><td><span className={`badge ${r.status==='paid'?'badge-paid':'badge-void'}`}>{t(r.status)}</span></td><td className="text-right">{money(Number(r.total))}</td></tr>)}
            {!recent.length && <tr><td colSpan={4} className="text-center text-[var(--muted)] py-8">{t("no_sales")}</td></tr>}
          </tbody></table>
        </div>
      </div>
      <div className="card p-5">
        <h2 className="font-semibold mb-4">{t("low_stock")}</h2>
        <ul className="space-y-3">
          {low.map(p => <li key={p.id} className="flex justify-between items-center border-b border-[var(--border)] pb-3 last:border-0 last:pb-0">
            <div><div className="font-medium">{p.name}</div><div className="text-xs text-[var(--muted)]">{p.sku}</div></div>
            <span className="badge badge-low">{p.stock} / {p.reorderLevel}</span>
          </li>)}
          {!low.length && <li className="text-[var(--muted)]">{t("no_low_stock")}</li>}
        </ul>
      </div>
    </div>
  </div>;
}
