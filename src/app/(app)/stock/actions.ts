"use server";
import { db } from "@/lib/db";
import { products, stockMoves } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { requireUser } from "@/lib/server";
import { revalidatePath } from "next/cache";

export async function adjustStock(_: any, formData: FormData) {
  const { user, t } = await requireUser("stock", true);
  const productId = Number(formData.get("product_id") || 0);
  const direction = String(formData.get("direction") || "in") === "out" ? "out" : "in";
  const qty = Number(formData.get("qty") || 0);
  const note = String(formData.get("note") || "").trim();
  if (qty <= 0) return { error: t("qty_positive") };
  if (!note) return { error: t("reason_required") };
  const [p] = await db().select().from(products).where(and(eq(products.id, productId), eq(products.storeId, user.storeId)));
  if (!p) return { error: t("no_results") };
  const delta = direction === "in" ? qty : -qty;
  const balance = Number(p.stock) + delta;
  if (balance < -1e-9) return { error: t("insufficient_stock") };
  await db().transaction(async (tx) => {
    await tx.update(products).set({ stock: balance }).where(eq(products.id, p.id));
    await tx.insert(stockMoves).values({ storeId: user.storeId, productId: p.id, kind: direction, qty: delta, balanceAfter: balance, ref: "ADJ", note, userId: user.id });
  });
  revalidatePath("/stock"); revalidatePath("/products"); revalidatePath("/dashboard");
  return { ok: true };
}
