"use server";
import { db } from "@/lib/db";
import { sales, saleItems, products, stockMoves } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { requireUser } from "@/lib/server";
import { revalidatePath } from "next/cache";
import { isWebsiteOrder, isWebsiteOrderStatus } from "@/lib/web-orders";

export type UpdateWebsiteOrderStatusState = { error?: string; ok?: string } | null;

export async function updateWebsiteOrderStatus(
  _: UpdateWebsiteOrderStatusState,
  formData: FormData,
): Promise<UpdateWebsiteOrderStatusState> {
  const { user, t } = await requireUser("sales", true);
  const id = Number(formData.get("id"));
  const status = formData.get("fulfillmentStatus");
  if (!Number.isSafeInteger(id) || id < 1 || typeof status !== "string" || !isWebsiteOrderStatus(status)) {
    return { error: t("invalid_order_status") };
  }

  const [sale] = await db().select({
    id: sales.id,
    notes: sales.notes,
    status: sales.status,
    fulfillmentStatus: sales.fulfillmentStatus,
    total: sales.total,
  }).from(sales).where(and(eq(sales.id, id), eq(sales.storeId, user.storeId)));
  if (!sale || !isWebsiteOrder(sale.notes)) return { error: t("not_website_order") };

  if (
    (sale.fulfillmentStatus === "completed" || sale.fulfillmentStatus === "cancelled") &&
    sale.fulfillmentStatus !== status
  ) {
    return { error: t("order_status_final") };
  }
  if (status === "cancelled" && sale.status === "paid") {
    return { error: t("paid_order_cannot_cancel") };
  }

  const updates = status === "completed"
    ? { fulfillmentStatus: status, status: "paid", paid: Number(sale.total), changeDue: 0 }
    : status === "cancelled"
      ? { fulfillmentStatus: status, status: "cancelled", paid: 0, changeDue: 0 }
      : { fulfillmentStatus: status };
  const [updated] = await db().update(sales).set(updates)
    .where(and(
      eq(sales.id, id),
      eq(sales.storeId, user.storeId),
      eq(sales.fulfillmentStatus, sale.fulfillmentStatus),
    ))
    .returning({ id: sales.id });
  if (!updated) return { error: t("order_status_changed") };

  revalidatePath(`/sales/${id}`);
  revalidatePath("/sales");
  revalidatePath(`/invoices/${id}`);
  revalidatePath("/invoices");
  revalidatePath("/dashboard");
  revalidatePath("/reports");
  revalidatePath("/reports/export");
  revalidatePath(`/shop/${encodeURIComponent(user.storeId)}/account`);
  return { ok: t("order_status_saved") };
}

export async function voidSale(_: { error?: string; ok?: boolean } | null, formData: FormData) {
  const { user, t } = await requireUser("sales", true);
  const id = Number(formData.get("id") || 0);
  const [sale] = await db().select().from(sales).where(and(eq(sales.id, id), eq(sales.storeId, user.storeId)));
  if (!sale) return { error: t("no_results") };
  if (isWebsiteOrder(sale.notes)) return { error: t("website_order_void_not_supported") };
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
