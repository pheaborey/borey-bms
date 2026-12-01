import { requireUser, fmtMoney } from "@/lib/server";
import { db } from "@/lib/db";
import { products, stockMoves } from "@/lib/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { PageHeader } from "@/components/PageHeader";
import { AdjustForm } from "./AdjustForm";

export const dynamic = "force-dynamic";

export default async function StockPage() {
  const { user, settings, t } = await requireUser("stock");
  const prods = await db().select({ id: products.id, sku: products.sku, name: products.name, stock: products.stock, reorderLevel: products.reorderLevel, unit: products.unit, active: products.active })
    .from(products).where(and(eq(products.storeId, user.storeId), eq(products.active, true))).orderBy(products.name);
  const low = prods.filter(p => Number(p.stock) <= Number(p.reorderLevel));
  const moves = await db().select({ id: stockMoves.id, kind: stockMoves.kind, qty: stockMoves.qty, balanceAfter: stockMoves.balanceAfter, ref: stockMoves.ref, note: stockMoves.note, createdAt: stockMoves.createdAt, productName: products.name, sku: products.sku })
    .from(stockMoves).innerJoin(products, and(eq(stockMoves.productId, products.id), eq(products.storeId, user.storeId)))
    .where(eq(stockMoves.storeId, user.storeId)).orderBy(desc(stockMoves.id)).limit(40);
  const canWrite = ["admin","manager"].includes(user.role) || user.perms?.stock?.write;
  return <div>
    <PageHeader title={t("stock")} subtitle={t("stock_sub")} />
    {canWrite && <div className="card p-4 mb-6"><h2 className="font-medium mb-3">{t("adjust_stock")}</h2><AdjustForm products={prods.map(p=>({id:p.id,name:p.name,sku:p.sku,stock:Number(p.stock)}))} labels={{product:t("product"),direction:t("direction"),stock_in:t("stock_in"),stock_out:t("stock_out"),qty:t("qty"),reason:t("reason"),save:t("save"),saved:t("saved")}} /></div>}
    <div className="grid lg:grid-cols-2 gap-6 mb-6">
      <div className="card"><div className="p-4 border-b border-[var(--border)] font-medium">{t("low_stock")}</div>
        <div className="table-wrap"><table><thead><tr><th>{t("product")}</th><th>{t("sku")}</th><th className="text-right">{t("stock")}</th><th className="text-right">{t("reorder_level")}</th></tr></thead><tbody>
          {low.map(p => <tr key={p.id}><td>{p.name}</td><td>{p.sku}</td><td className="text-right text-red-600 font-medium">{p.stock} {p.unit}</td><td className="text-right">{p.reorderLevel}</td></tr>)}
          {!low.length && <tr><td colSpan={4} className="text-center py-6 text-[var(--muted)]">{t("no_results")}</td></tr>}
        </tbody></table></div>
      </div>
      <div className="card"><div className="p-4 border-b border-[var(--border)] font-medium">{t("stock_on_hand")}</div>
        <div className="table-wrap"><table><thead><tr><th>{t("product")}</th><th className="text-right">{t("stock")}</th><th className="text-right">{t("value")}</th></tr></thead><tbody>
          {prods.slice(0,10).map(p => <tr key={p.id}><td>{p.name}</td><td className="text-right">{p.stock} {p.unit}</td><td className="text-right text-[var(--muted)]">—</td></tr>)}
          {!prods.length && <tr><td colSpan={3} className="text-center py-6 text-[var(--muted)]">{t("no_results")}</td></tr>}
        </tbody></table></div>
      </div>
    </div>
    <div className="card"><div className="p-4 border-b border-[var(--border)] font-medium">{t("recent_movements")}</div>
      <div className="table-wrap"><table><thead><tr><th>{t("date")}</th><th>{t("product")}</th><th>{t("type")}</th><th className="text-right">{t("qty")}</th><th className="text-right">{t("balance")}</th><th>{t("ref")}</th><th>{t("note")}</th></tr></thead><tbody>
        {moves.map(m => <tr key={m.id}><td className="whitespace-nowrap">{m.createdAt ? new Date(m.createdAt).toLocaleString() : ""}</td><td>{m.productName} <span className="text-[var(--muted)]">{m.sku}</span></td><td>{t(m.kind)}</td><td className={`text-right ${Number(m.qty)<0?"text-red-600":"text-green-600"}`}>{Number(m.qty)>0?"+":""}{m.qty}</td><td className="text-right">{m.balanceAfter}</td><td>{m.ref||""}</td><td>{m.note||""}</td></tr>)}
        {!moves.length && <tr><td colSpan={7} className="text-center py-6 text-[var(--muted)]">{t("no_results")}</td></tr>}
      </tbody></table></div>
    </div>
  </div>;
}
