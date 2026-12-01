import { requireUser, fmtMoney } from "@/lib/server";
import { db } from "@/lib/db";
import { sales, saleItems, expenses, purchaseOrders, suppliers, products } from "@/lib/db/schema";
import { and, eq, gte, lte, desc, sql } from "drizzle-orm";
import { PageHeader } from "@/components/PageHeader";
import Link from "next/link";

export const dynamic = "force-dynamic";

function parseRange(start?: string, end?: string) {
  const today = new Date();
  const endS = end && /^\d{4}-\d{2}-\d{2}$/.test(end) ? end : today.toISOString().slice(0,10);
  const d = new Date(today); d.setDate(d.getDate()-29);
  const startS = start && /^\d{4}-\d{2}-\d{2}$/.test(start) ? start : d.toISOString().slice(0,10);
  return startS <= endS ? { start: startS, end: endS } : { start: endS, end: startS };
}

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ start?: string; end?: string }> }) {
  const { user, settings, t } = await requireUser("reports");
  const sp = await searchParams;
  const { start, end } = parseRange(sp.start, sp.end);
  const storeId = user.storeId;
  const wherePaid = and(eq(sales.storeId, storeId), eq(sales.status, "paid"), gte(sales.saleDate, start), lte(sales.saleDate, end));

  const paidRows = await db().select({ total: sales.total }).from(sales).where(wherePaid);
  const revenue = paidRows.reduce((s,r)=>s+Number(r.total),0);
  const tickets = paidRows.length;

  const cogsRows = await db().select({ qty: saleItems.qty, cost: saleItems.cost }).from(saleItems)
    .innerJoin(sales, and(eq(saleItems.saleId, sales.id), eq(sales.storeId, storeId)))
    .where(wherePaid);
  const cogs = cogsRows.reduce((s,r)=>s+Number(r.qty)*Number(r.cost),0);

  const expRows = await db().select({ amount: expenses.amount }).from(expenses)
    .where(and(eq(expenses.storeId, storeId), gte(expenses.expenseDate, start), lte(expenses.expenseDate, end)));
  const expTotal = expRows.reduce((s,r)=>s+Number(r.amount),0);

  const purRows = await db().select({ total: purchaseOrders.total }).from(purchaseOrders)
    .where(and(eq(purchaseOrders.storeId, storeId), eq(purchaseOrders.status, "received"), gte(purchaseOrders.orderDate, start), lte(purchaseOrders.orderDate, end)));
  const purTotal = purRows.reduce((s,r)=>s+Number(r.total),0);

  const gross = revenue - cogs;
  const net = gross - expTotal;

  const topItems = await db().select({ name: saleItems.name, qty: sql<number>`sum(${saleItems.qty})`, revenue: sql<number>`sum(${saleItems.lineTotal})` })
    .from(saleItems).innerJoin(sales, and(eq(saleItems.saleId, sales.id), eq(sales.storeId, storeId)))
    .where(wherePaid).groupBy(saleItems.productId, saleItems.name).orderBy(desc(sql`sum(${saleItems.lineTotal})`)).limit(8);

  const payRows = await db().select({ method: sales.paymentMethod, tickets: sql<number>`count(*)`, total: sql<number>`sum(${sales.total})` })
    .from(sales).where(wherePaid).groupBy(sales.paymentMethod).orderBy(desc(sql`sum(${sales.total})`));

  const trendRows = await db().select({ date: sales.saleDate, total: sql<number>`sum(${sales.total})` }).from(sales).where(wherePaid).groupBy(sales.saleDate);
  const byDate = new Map(trendRows.map(r => [r.date, Number(r.total)]));
  const trend: {label:string; total:number}[] = [];
  const sd = new Date(start+"T00:00:00Z"); const ed = new Date(end+"T00:00:00Z");
  for (let d=new Date(sd); d<=ed; d.setUTCDate(d.getUTCDate()+1)) {
    const k = d.toISOString().slice(0,10);
    trend.push({ label: `${d.getUTCDate()}/${d.getUTCMonth()+1}`, total: byDate.get(k)||0 });
  }
  const peak = Math.max(1, ...trend.map(p=>p.total));
  const expByCat = await db().select({ category: expenses.category, total: sql<number>`sum(${expenses.amount})` }).from(expenses)
    .where(and(eq(expenses.storeId, storeId), gte(expenses.expenseDate, start), lte(expenses.expenseDate, end))).groupBy(expenses.category).orderBy(desc(sql`sum(${expenses.amount})`));

  const exportLink = (type:string) => `/reports/export?type=${type}&start=${start}&end=${end}`;
  const kpi = (label:string, value:string) => <div className="card p-4"><div className="text-sm text-[var(--muted)]">{label}</div><div className="text-xl font-semibold mt-1">{value}</div></div>;

  return <div>
    <PageHeader title={t("reports")} subtitle={t("reports_sub")} />
    <form className="card p-4 mb-6 flex flex-wrap gap-3 items-end">
      <label className="block"><span className="text-sm text-[var(--muted)]">{t("from")}</span><input type="date" name="start" defaultValue={start} className="input mt-1" /></label>
      <label className="block"><span className="text-sm text-[var(--muted)]">{t("to")}</span><input type="date" name="end" defaultValue={end} className="input mt-1" /></label>
      <button className="btn btn-primary">{t("apply")}</button>
      <div className="flex gap-2 flex-wrap ml-auto">
        <Link href={exportLink("sales")} className="btn btn-ghost">{t("export_sales_csv")}</Link>
        <Link href={exportLink("purchases")} className="btn btn-ghost">{t("purchases")}</Link>
        <Link href={exportLink("expenses")} className="btn btn-ghost">{t("expenses")}</Link>
        <Link href={exportLink("stock")} className="btn btn-ghost">{t("stock")}</Link>
        <Link href={exportLink("attendance")} className="btn btn-ghost">{t("attendance")}</Link>
      </div>
    </form>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {kpi(t("revenue"), fmtMoney(revenue, settings))}
      {kpi(t("sales_count"), String(tickets))}
      {kpi(t("cost_of_goods"), fmtMoney(cogs, settings))}
      {kpi(t("gross_profit"), fmtMoney(gross, settings))}
      {kpi(t("expenses"), fmtMoney(expTotal, settings))}
      {kpi(t("net_profit"), fmtMoney(net, settings))}
      {kpi(t("purchases_received"), fmtMoney(purTotal, settings))}
      {kpi(t("avg_ticket"), fmtMoney(tickets?revenue/tickets:0, settings))}
    </div>
    <div className="card p-4 mb-6">
      <div className="font-medium mb-4">{t("sales_trend")}</div>
      <div className="flex items-end gap-1 h-40">{trend.map((p,i)=><div key={i} className="flex-1 flex flex-col items-center gap-1"><div className="w-full bg-[var(--primary)]/80 rounded-t" style={{height:`${Math.max(2,(p.total/peak)*100)}%`}} title={`${p.label}: ${fmtMoney(p.total,settings)}`} /><span className="text-[10px] text-[var(--muted)] hidden sm:block">{i%Math.ceil(trend.length/12||1)===0?p.label:""}</span></div>)}</div>
    </div>
    <div className="grid lg:grid-cols-2 gap-6 mb-6">
      <div className="card"><div className="p-4 border-b border-[var(--border)] font-medium">{t("top_products")}</div>
        <div className="table-wrap"><table><thead><tr><th>{t("product")}</th><th className="text-right">{t("qty")}</th><th className="text-right">{t("revenue")}</th></tr></thead><tbody>
          {topItems.map((r:any,i:number)=><tr key={i}><td>{r.name}</td><td className="text-right">{Number(r.qty)}</td><td className="text-right">{fmtMoney(Number(r.revenue),settings)}</td></tr>)}
          {!topItems.length && <tr><td colSpan={3} className="text-center py-6 text-[var(--muted)]">{t("no_results")}</td></tr>}
        </tbody></table></div>
      </div>
      <div className="card"><div className="p-4 border-b border-[var(--border)] font-medium">{t("payments")}</div>
        <div className="table-wrap"><table><thead><tr><th>{t("payment")}</th><th className="text-right">{t("tickets")}</th><th className="text-right">{t("total")}</th></tr></thead><tbody>
          {payRows.map((r:any,i:number)=><tr key={i}><td>{t(r.method)}</td><td className="text-right">{Number(r.tickets)}</td><td className="text-right">{fmtMoney(Number(r.total),settings)}</td></tr>)}
          {!payRows.length && <tr><td colSpan={3} className="text-center py-6 text-[var(--muted)]">{t("no_results")}</td></tr>}
        </tbody></table></div>
      </div>
    </div>
    <div className="card"><div className="p-4 border-b border-[var(--border)] font-medium">{t("expenses_by_category")}</div>
      <div className="table-wrap"><table><thead><tr><th>{t("category")}</th><th className="text-right">{t("total")}</th></tr></thead><tbody>
        {expByCat.map((r:any,i:number)=><tr key={i}><td>{t(r.category)}</td><td className="text-right">{fmtMoney(Number(r.total),settings)}</td></tr>)}
        {!expByCat.length && <tr><td colSpan={2} className="text-center py-6 text-[var(--muted)]">{t("no_results")}</td></tr>}
      </tbody></table></div>
    </div>
  </div>;
}
