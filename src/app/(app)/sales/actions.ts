"use server";
import { db } from "@/lib/db";
import { sales, saleItems, products, stockMoves } from "@/lib/db/schema";
import { and, eq, sql } from "drizzle-orm";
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
    fulfillmentStatus: sales.fulfillmentStatus,
    stockDeducted: sales.stockDeducted,
    total: sales.total,
  }).from(sales).where(and(eq(sales.id, id), eq(sales.storeId, user.storeId)));
  if (!sale || !isWebsiteOrder(sale.notes)) return { error: t("not_website_order") };

  const deductStock = status === "completed" && !sale.stockDeducted;
  const restoreStock = status !== "completed" && sale.stockDeducted;
  const result = (await db().execute(sql`
    WITH order_items AS MATERIALIZED (
      SELECT product_id, SUM(qty)::real AS qty
      FROM sale_items
      WHERE store_id = ${user.storeId} AND sale_id = ${id}
      GROUP BY product_id
    ),
    locked_products AS MATERIALIZED (
      SELECT p.id, p.stock
      FROM products p
      JOIN order_items oi ON oi.product_id = p.id
      WHERE p.store_id = ${user.storeId}
        AND (${deductStock} OR ${restoreStock})
      ORDER BY p.id
      FOR UPDATE OF p
    ),
    stock_check AS (
      SELECT COUNT(lp.id) = (SELECT COUNT(*) FROM order_items)
        AND COALESCE(BOOL_AND(lp.stock >= oi.qty), FALSE) AS has_stock
      FROM order_items oi
      LEFT JOIN locked_products lp ON lp.id = oi.product_id
    ),
    updated_sale AS (
      UPDATE sales s
      SET fulfillment_status = ${status},
          status = CASE WHEN ${status} = 'completed' THEN 'paid' ELSE 'pending' END,
          paid = CASE WHEN ${status} = 'completed' THEN s.total ELSE 0 END,
          change_due = 0,
          stock_deducted = ${status === "completed"}
      WHERE s.id = ${id}
        AND s.store_id = ${user.storeId}
        AND s.fulfillment_status = ${sale.fulfillmentStatus}
        AND (NOT ${deductStock} OR (SELECT has_stock FROM stock_check))
      RETURNING s.id, s.number
    ),
    adjusted_products AS (
      UPDATE products p
      SET stock = p.stock + CASE WHEN ${deductStock} THEN -oi.qty ELSE oi.qty END
      FROM order_items oi
      JOIN updated_sale us ON TRUE
      WHERE p.id = oi.product_id
        AND p.store_id = ${user.storeId}
        AND (${deductStock} OR ${restoreStock})
      RETURNING p.id, p.stock AS balance_after, oi.qty, us.number
    ),
    inserted_moves AS (
      INSERT INTO stock_moves (store_id, product_id, kind, qty, balance_after, ref, note, user_id)
      SELECT ${user.storeId},
             ap.id,
             CASE WHEN ${deductStock} THEN 'sale' ELSE 'void' END,
             CASE WHEN ${deductStock} THEN -ap.qty ELSE ap.qty END,
             ap.balance_after,
             ap.number,
             CASE WHEN ${deductStock} THEN 'Website order completed' ELSE 'Website order reopened' END,
             ${user.id}
      FROM adjusted_products ap
      RETURNING id
    )
    SELECT (SELECT id FROM updated_sale) AS updated_id,
           COALESCE((SELECT has_stock FROM stock_check), FALSE) AS stock_available
  `)).rows[0];

  if (!result?.updated_id) {
    if (deductStock && !result?.stock_available) return { error: t("website_order_insufficient_stock") };
    return { error: t("order_status_changed") };
  }

  revalidatePath(`/sales/${id}`);
  revalidatePath("/sales");
  revalidatePath(`/invoices/${id}`);
  revalidatePath("/invoices");
  revalidatePath("/dashboard");
  revalidatePath("/reports");
  revalidatePath("/reports/export");
  if (deductStock || restoreStock) {
    revalidatePath("/products");
    revalidatePath("/stock");
    revalidatePath(`/shop/${encodeURIComponent(user.storeId)}`);
  }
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
