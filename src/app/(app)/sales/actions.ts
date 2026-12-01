"use server";
import { db } from "@/lib/db";
import { sales, saleItems, products, stockMoves } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { requireUser } from "@/lib/server";
import { revalidatePath } from "next/cache";

export async function voidSale(_: any, formData: FormData) {
  const { user, t } = await requireUser("sales", true);
  const id = Number(formData.get("id") || 0);
  const [sale] = await db().select().from(sales).where(and(eq(sales.id, id), eq(sales.storeId, user.storeId)));
  if (!sale) return { error: t("no_results") };
  if (sale.status !== "paid") return { error: t("already_void") };
  const items = await db().select().from(saleItems).where(and(eq(saleItems.saleId, id), eq(saleItems.storeId, user.storeId)));
  await db().transaction(async (tx) => {
    for (const item of items) {
      const [p] = await tx.select().from(products).where(and(eq(products.id, item.productId), eq(products.storeId, user.storeId)));
      if (!p) continue;
      const balance = Number(p.stock) + Number(item.qty);
      await tx.update(products).set({ stock: balance }).where(eq(products.id, p.id));
      await tx.insert(stockMoves).values({ storeId: user.storeId, productId: p.id, kind: "void", qty: Number(item.qty), balanceAfter: balance, ref: sale.number, note: "Voided sale", userId: user.id });
    }
    await tx.update(sales).set({ status: "void" }).where(eq(sales.id, id));
  });
  revalidatePath(`/sales/${id}`); revalidatePath("/sales"); revalidatePath("/invoices"); revalidatePath("/products"); revalidatePath("/stock");
  return { ok: true };
}
