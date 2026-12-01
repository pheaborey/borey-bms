"use server";
import { db } from "@/lib/db";
import { users, rolePermissions, employees, customers, suppliers, categories, products, stockMoves, purchaseOrders, purchaseItems, sales, saleItems, expenses, attendance, settings } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";
import { requireUser } from "@/lib/server";
import { revalidatePath } from "next/cache";

export async function restoreBackup(_: any, formData: FormData) {
  const { user } = await requireUser("backups", true);
  const file = formData.get("backup_file");
  if (!(file instanceof File) || !file.size) return { error: "Select a backup file." };
  if (file.size > 50 * 1024 * 1024) return { error: "Backup file too large." };
  let data: any;
  try { data = JSON.parse(await file.text()); } catch { return { error: "Invalid backup file." }; }
  if (!data?.tables || data?.version !== 1) return { error: "Unsupported backup format." };
  const sid = user.storeId;
  const t = data.tables;
  // Basic validation
  for (const k of ["users","settings"]) if (!Array.isArray(t[k])) return { error: "Invalid backup file." };

  try {
    await db().transaction(async (tx) => {
      // delete in dependency order
      await tx.delete(saleItems).where(eq(saleItems.storeId, sid));
      await tx.delete(sales).where(eq(sales.storeId, sid));
      await tx.delete(purchaseItems).where(eq(purchaseItems.storeId, sid));
      await tx.delete(purchaseOrders).where(eq(purchaseOrders.storeId, sid));
      await tx.delete(stockMoves).where(eq(stockMoves.storeId, sid));
      await tx.delete(expenses).where(eq(expenses.storeId, sid));
      await tx.delete(attendance).where(eq(attendance.storeId, sid));
      await tx.delete(products).where(eq(products.storeId, sid));
      await tx.delete(categories).where(eq(categories.storeId, sid));
      await tx.delete(customers).where(eq(customers.storeId, sid));
      await tx.delete(suppliers).where(eq(suppliers.storeId, sid));
      await tx.delete(employees).where(eq(employees.storeId, sid));
      await tx.delete(rolePermissions).where(eq(rolePermissions.storeId, sid));
      await tx.delete(settings).where(eq(settings.storeId, sid));
      await tx.delete(users).where(eq(users.storeId, sid));

      const ins = async (table: any, rows: any[]) => { if (Array.isArray(rows) && rows.length) for (const r of rows) await tx.insert(table).values({ ...r, storeId: sid }); };
      await ins(users, t.users);
      await ins(rolePermissions, t.role_permissions);
      await ins(employees, t.employees);
      await ins(customers, t.customers);
      await ins(suppliers, t.suppliers);
      await ins(categories, t.categories);
      await ins(products, t.products);
      await ins(stockMoves, t.stock_moves);
      await ins(purchaseOrders, t.purchase_orders);
      await ins(purchaseItems, t.purchase_items);
      await ins(sales, t.sales);
      await ins(saleItems, t.sale_items);
      await ins(expenses, t.expenses);
      await ins(attendance, t.attendance);
      await ins(settings, t.settings);

      // reset sequences for serial tables
      const seqs = ["users","employees","customers","suppliers","categories","products","stock_moves","purchase_orders","purchase_items","sales","sale_items","expenses","attendance"];
      for (const tbl of seqs) await tx.execute(sql.raw(`SELECT setval(pg_get_serial_sequence('${tbl}','id'), COALESCE((SELECT MAX(id) FROM ${tbl}),1))`));
    });
  } catch (e:any) { return { error: "Restore failed: " + (e?.message || "unknown error") }; }
  revalidatePath("/");
  return { ok: true };
}
