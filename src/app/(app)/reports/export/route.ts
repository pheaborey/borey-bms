import { requireUser } from "@/lib/server";
import { db } from "@/lib/db";
import { sales, saleItems, customers, expenses, purchaseOrders, suppliers, products, attendance, employees } from "@/lib/db/schema";
import { and, eq, gte, lte, sql, desc } from "drizzle-orm";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

function csv(headers: string[], rows: any[][], filename: string) {
  const esc = (v: any) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g,'""')}"` : s; };
  const body = "\uFEFF" + [headers.join(","), ...rows.map(r => r.map(esc).join(","))].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}"` } });
}

export async function GET(req: NextRequest) {
  const { user } = await requireUser("reports");
  const sp = req.nextUrl.searchParams;
  const type = sp.get("type") || "sales";
  const end = sp.get("end") || new Date().toISOString().slice(0,10);
  const start = sp.get("start") || new Date(Date.now()-29*86400000).toISOString().slice(0,10);
  const storeId = user.storeId;

  if (type === "sales") {
    const rows = await db().select({ number: sales.number, date: sales.saleDate, customer: customers.name, payment: sales.paymentMethod, status: sales.status, subtotal: sales.subtotal, discount: sales.discount, tax: sales.tax, total: sales.total })
      .from(sales).leftJoin(customers, and(eq(sales.customerId, customers.id), eq(customers.storeId, storeId)))
      .where(and(eq(sales.storeId, storeId), gte(sales.saleDate, start), lte(sales.saleDate, end))).orderBy(sales.saleDate, sales.id);
    return csv(["number","date","customer","payment","status","subtotal","discount","tax","total"], rows.map(r=>[r.number,r.date,r.customer||"",r.payment,r.status,r.subtotal,r.discount,r.tax,r.total]), `sales-${start}-to-${end}.csv`);
  }
  if (type === "purchases") {
    const rows = await db().select({ number: purchaseOrders.number, date: purchaseOrders.orderDate, supplier: suppliers.name, status: purchaseOrders.status, total: purchaseOrders.total })
      .from(purchaseOrders).innerJoin(suppliers, and(eq(purchaseOrders.supplierId, suppliers.id), eq(suppliers.storeId, storeId)))
      .where(and(eq(purchaseOrders.storeId, storeId), gte(purchaseOrders.orderDate, start), lte(purchaseOrders.orderDate, end))).orderBy(desc(purchaseOrders.orderDate));
    return csv(["number","date","supplier","status","total"], rows.map(r=>[r.number,r.date,r.supplier,r.status,r.total]), `purchases-${start}-to-${end}.csv`);
  }
  if (type === "stock") {
    const rows = await db().select({ sku: products.sku, name: products.name, stock: products.stock, unit: products.unit, cost: products.cost, price: products.price, reorder: products.reorderLevel })
      .from(products).where(and(eq(products.storeId, storeId), eq(products.active, true))).orderBy(products.name);
    return csv(["sku","product","on_hand","unit","unit_cost","unit_price","reorder_at","stock_value"], rows.map(r=>[r.sku,r.name,r.stock,r.unit,r.cost,r.price,r.reorder, +(Number(r.stock)*Number(r.cost)).toFixed(2)]), `stock-current.csv`);
  }
  if (type === "expenses") {
    const rows = await db().select().from(expenses).where(and(eq(expenses.storeId, storeId), gte(expenses.expenseDate, start), lte(expenses.expenseDate, end))).orderBy(desc(expenses.expenseDate));
    return csv(["date","category","amount","note"], rows.map(r=>[r.expenseDate,r.category,r.amount,r.note||""]), `expenses-${start}-to-${end}.csv`);
  }
  if (type === "attendance") {
    const rows = await db().select({ date: attendance.workDate, name: employees.fullName, dept: employees.department, pos: employees.position, status: attendance.status, cin: attendance.checkIn, cout: attendance.checkOut, note: attendance.note })
      .from(attendance).innerJoin(employees, and(eq(attendance.employeeId, employees.id), eq(employees.storeId, storeId)))
      .where(and(eq(attendance.storeId, storeId), gte(attendance.workDate, start), lte(attendance.workDate, end))).orderBy(desc(attendance.workDate));
    return csv(["work_date","employee","department","position","status","check_in","check_out","note"], rows.map(r=>[r.date,r.name,r.dept||"",r.pos||"",r.status,r.cin||"",r.cout||"",r.note||""]), `attendance-${start}-to-${end}.csv`);
  }
  return new Response("Unknown report type", { status: 400 });
}
