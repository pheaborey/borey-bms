"use server";
import { db } from "@/lib/db";
import { purchaseOrders, purchaseItems, products, suppliers, stockMoves } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { requireUser } from "@/lib/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function savePurchase(_: any, formData: FormData) {
  const { user, t } = await requireUser("purchases", true);
  const supplierId = Number(formData.get("supplier_id") || 0);
  const orderDate = String(formData.get("order_date") || "").trim() || new Date().toISOString().slice(0,10);
  const notes = String(formData.get("notes") || "").trim();
  const pids = formData.getAll("product_id").map(String);
  const qtys = formData.getAll("qty").map(String);
  const costs = formData.getAll("cost").map(String);
  if (!supplierId) return { error: t("supplier_required") };
  const [sup] = await db().select({id:suppliers.id}).from(suppliers).where(and(eq(suppliers.id,supplierId), eq(suppliers.storeId,user.storeId)));
  if (!sup) return { error: t("supplier_required") };
  const merged = new Map<number,{qty:number,cost:number}>();
  for (let i=0;i<pids.length;i++) {
    const pid=Number(pids[i]); const qty=Number(qtys[i]); const cost=Number(costs[i]);
    if (!pid || qty<=0 || cost<0) continue;
    const prev = merged.get(pid) || {qty:0,cost};
    prev.qty += qty; prev.cost = cost; merged.set(pid, prev);
  }
  if (!merged.size) return { error: t("at_least_one_line") };
  const lines: {pid:number;qty:number;cost:number;lineTotal:number}[] = [];
  for (const [pid, v] of merged) {
    const [p] = await db().select({id:products.id}).from(products).where(and(eq(products.id,pid), eq(products.storeId,user.storeId), eq(products.active,true)));
    if (!p) continue;
    lines.push({ pid, qty:v.qty, cost:+v.cost.toFixed(2), lineTotal:+(v.qty*v.cost).toFixed(2) });
  }
  if (!lines.length) return { error: t("at_least_one_line") };
  const total = +lines.reduce((s,l)=>s+l.lineTotal,0).toFixed(2);
  const result = await db().transaction(async (tx) => {
    const last = await tx.select({id:purchaseOrders.id}).from(purchaseOrders).where(eq(purchaseOrders.storeId,user.storeId)).orderBy(purchaseOrders.id);
    const nextNum = last.length ? Math.max(...last.map(r=>r.id))+1 : 1;
    const number = `PO-${String(nextNum).padStart(5,"0")}`;
    const [po] = await tx.insert(purchaseOrders).values({ storeId:user.storeId, number, supplierId, status:"ordered", orderDate, notes, total, userId:user.id }).returning({id:purchaseOrders.id});
    for (const l of lines) await tx.insert(purchaseItems).values({ storeId:user.storeId, poId:po.id, productId:l.pid, qty:l.qty, cost:l.cost, lineTotal:l.lineTotal });
    return po.id;
  });
  revalidatePath("/purchases"); redirect(`/purchases/${result}`);
}

export async function receivePurchase(_: any, formData: FormData) {
  const { user, t } = await requireUser("purchases", true);
  const id = Number(formData.get("id")||0);
  const [po] = await db().select().from(purchaseOrders).where(and(eq(purchaseOrders.id,id), eq(purchaseOrders.storeId,user.storeId)));
  if (!po) return { error: t("no_results") };
  if (po.status !== "ordered") return { error: t("cannot_receive") };
  const items = await db().select().from(purchaseItems).where(and(eq(purchaseItems.poId,id), eq(purchaseItems.storeId,user.storeId)));
  await db().transaction(async (tx) => {
    for (const item of items) {
      const [p] = await tx.select().from(products).where(and(eq(products.id,item.productId), eq(products.storeId,user.storeId)));
      if (!p) continue;
      const balance = Number(p.stock) + Number(item.qty);
      await tx.update(products).set({ stock: balance }).where(eq(products.id,p.id));
      await tx.insert(stockMoves).values({ storeId:user.storeId, productId:p.id, kind:"purchase", qty:Number(item.qty), balanceAfter:balance, ref:po.number, note:"Goods received", userId:user.id });
    }
    await tx.update(purchaseOrders).set({ status:"received" }).where(eq(purchaseOrders.id,id));
  });
  revalidatePath(`/purchases/${id}`); revalidatePath("/purchases"); revalidatePath("/stock"); revalidatePath("/products");
  return { ok: true };
}

export async function cancelPurchase(_: any, formData: FormData) {
  const { user, t } = await requireUser("purchases", true);
  const id = Number(formData.get("id")||0);
  const [po] = await db().select().from(purchaseOrders).where(and(eq(purchaseOrders.id,id), eq(purchaseOrders.storeId,user.storeId)));
  if (!po) return { error: t("no_results") };
  if (po.status !== "ordered") return { error: t("cannot_receive") };
  await db().update(purchaseOrders).set({ status:"cancelled" }).where(eq(purchaseOrders.id,id));
  revalidatePath(`/purchases/${id}`); revalidatePath("/purchases");
  return { ok: true };
}
