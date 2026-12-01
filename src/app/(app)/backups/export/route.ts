import { requireUser } from "@/lib/server";
import { db } from "@/lib/db";
import { users, rolePermissions, employees, customers, suppliers, categories, products, stockMoves, purchaseOrders, purchaseItems, sales, saleItems, expenses, attendance, settings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const { user } = await requireUser("backups");
  const sid = user.storeId;
  const data = {
    version: 1,
    exportedAt: new Date().toISOString(),
    storeId: sid,
    tables: {
      users: await db().select().from(users).where(eq(users.storeId, sid)),
      role_permissions: await db().select().from(rolePermissions).where(eq(rolePermissions.storeId, sid)),
      employees: await db().select().from(employees).where(eq(employees.storeId, sid)),
      customers: await db().select().from(customers).where(eq(customers.storeId, sid)),
      suppliers: await db().select().from(suppliers).where(eq(suppliers.storeId, sid)),
      categories: await db().select().from(categories).where(eq(categories.storeId, sid)),
      products: await db().select().from(products).where(eq(products.storeId, sid)),
      stock_moves: await db().select().from(stockMoves).where(eq(stockMoves.storeId, sid)),
      purchase_orders: await db().select().from(purchaseOrders).where(eq(purchaseOrders.storeId, sid)),
      purchase_items: await db().select().from(purchaseItems).where(eq(purchaseItems.storeId, sid)),
      sales: await db().select().from(sales).where(eq(sales.storeId, sid)),
      sale_items: await db().select().from(saleItems).where(eq(saleItems.storeId, sid)),
      expenses: await db().select().from(expenses).where(eq(expenses.storeId, sid)),
      attendance: await db().select().from(attendance).where(eq(attendance.storeId, sid)),
      settings: await db().select().from(settings).where(eq(settings.storeId, sid)),
    },
  };
  const name = `boreybms-backup-${sid}-${new Date().toISOString().replace(/[:.]/g,"-")}.json`;
  return new Response(JSON.stringify(data), { headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="${name}"` } });
}
