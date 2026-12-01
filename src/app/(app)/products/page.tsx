import { requireUser } from "@/lib/server"; import { db } from "@/lib/db"; import { products, categories } from "@/lib/db/schema"; import { eq } from "drizzle-orm";
import Link from "next/link"; import { PageHeader } from "@/components/PageHeader"; import { deleteProduct } from "./actions"; import { formatMoney, fmtQty } from "@/lib/format";
export const dynamic="force-dynamic";
export default async function ProductsPage({searchParams}:{searchParams:Promise<{q?:string}>}){
  const {user,settings,t}=await requireUser("products");
  const q=((await searchParams).q||"").toLowerCase();
  const cats = await db().select().from(categories).where(eq(categories.storeId,user.storeId));
  const catMap = Object.fromEntries(cats.map(c=>[c.id,c.name]));
  const rows = (await db().select().from(products).where(eq(products.storeId,user.storeId))).filter(r=>!q||[r.sku,r.name,catMap[r.categoryId||0]||""].some(v=>String(v||"").toLowerCase().includes(q)));
  const money=(v:number)=>formatMoney(v,settings.currency||"USD");
  return <div><PageHeader title={t("products")} actions={<><Link href="/catalogue" className="btn">{t("catalogue")}</Link><Link href="/products/new" className="btn btn-primary">{t("create")}</Link></>} />
  <div className="card"><div className="p-4 border-b border-[var(--border)]"><form><input name="q" defaultValue={q} placeholder={t("search")} className="input max-w-xs"/></form></div>
  <div className="table-wrap"><table><thead><tr><th>{t("product")}</th><th>{t("category")}</th><th className="text-right">{t("price")}</th><th className="text-right">{t("current_stock")}</th><th>{t("status")}</th><th></th></tr></thead><tbody>
    {rows.map(r=><tr key={r.id}><td><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-[var(--bg)] border border-[var(--border)] overflow-hidden flex items-center justify-center text-xs font-semibold">{r.imageMime ? <img src={`/api/products/${r.id}/image`} alt="" className="w-full h-full object-cover"/> : r.name.slice(0,1).toUpperCase()}</div><div><div className="font-medium">{r.name}</div><div className="text-xs text-[var(--muted)]">{r.sku}</div></div></div></td><td>{catMap[r.categoryId||0]||"—"}</td><td className="text-right">{money(Number(r.price))}</td><td className="text-right"><span className={Number(r.stock)<=Number(r.reorderLevel)?"text-[var(--danger)] font-semibold":""}>{fmtQty(Number(r.stock))}</span></td><td><span className={`badge ${r.active?"badge-active":"badge-inactive"}`}>{r.active?t("active"):t("inactive")}</span></td><td><div className="flex justify-end gap-2"><Link href={`/products/${r.id}/edit`} className="btn btn-ghost">{t("edit")}</Link><form action={deleteProduct}><input type="hidden" name="id" value={r.id}/><button className="btn btn-ghost text-[var(--danger)]">{t("delete")}</button></form></div></td></tr>)}
    {!rows.length && <tr><td colSpan={6} className="text-center py-8 text-[var(--muted)]">{t("no_results")}</td></tr>}
  </tbody></table></div></div></div>;
}
