import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { products, sales, saleItems, stockMoves, customers, settings as settingsTable } from "@/lib/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { getSession } from "@/lib/auth";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(()=>null);
  if (!body) return NextResponse.json({ ok:false, error:"Invalid request" }, { status:400 });
  const storeId = session.storeId;
  const [taxRow] = await db().select().from(settingsTable).where(and(eq(settingsTable.storeId,storeId), eq(settingsTable.key,"tax_rate")));
  const taxRate = Number(taxRow?.value || 0);
  const discount = Math.max(0, Number(body.discount||0));
  const method = ["cash","card","transfer"].includes(body.payment_method) ? body.payment_method : "cash";
  let customerId = body.customer_id ? Number(body.customer_id) : null;

  const merged: Record<number,number> = {};
  for (const l of body.lines||[]) { const pid=Number(l.product_id); const qty=Number(l.qty); if(pid>0 && qty>0) merged[pid]=(merged[pid]||0)+qty; }
  const ids = Object.keys(merged).map(Number);
  if (!ids.length) return NextResponse.json({ ok:false, error:"Cart is empty" }, { status:400 });

  try {
    const result = await db().transaction(async (tx) => {
      if (customerId) { const [c]=await tx.select({id:customers.id}).from(customers).where(and(eq(customers.id,customerId),eq(customers.storeId,storeId))); if(!c) customerId=null; }
      let subtotal = 0; const resolved:any[] = [];
      for (const pid of ids) {
        const [p] = await tx.select().from(products).where(and(eq(products.id,pid),eq(products.storeId,storeId),eq(products.active,true)));
        if (!p) throw new Error("insufficient");
        const qty = merged[pid];
        if (Number(p.stock) < qty) throw new Error("insufficient");
        const lineTotal = Math.round(Number(p.price) * qty * 100)/100;
        subtotal += lineTotal;
        resolved.push({ p, qty, lineTotal });
      }
      subtotal = Math.round(subtotal*100)/100;
      if (discount > subtotal + 0.001) throw new Error("discount");
      const tax = Math.round((subtotal-discount) * taxRate)/100;
      const total = Math.round((subtotal-discount+tax)*100)/100;
      let paid = Number(body.paid||0); let change = 0;
      if (method === "cash") { if (paid + 0.001 < total) throw new Error("short"); change = Math.round((paid-total)*100)/100; }
      else { paid = total; change = 0; }
      const [last] = await tx.select({ id: sales.id }).from(sales).where(eq(sales.storeId,storeId)).orderBy(sql`${sales.id} desc`).limit(1);
      const number = `INV-${String((last?.id||0)+1).padStart(5,"0")}`;
      const saleDate = new Date().toISOString().slice(0,10);
      const [sale] = await tx.insert(sales).values({ storeId, number, customerId, status:"paid", saleDate, subtotal, discount:Math.round(discount*100)/100, taxRate, tax, total, paid, changeDue:change, paymentMethod:method, userId: session.uid }).returning({ id: sales.id });
      for (const r of resolved) {
        await tx.insert(saleItems).values({ storeId, saleId: sale.id, productId: r.p.id, name: r.p.name, qty:r.qty, price:Number(r.p.price), cost:Number(r.p.cost), lineTotal:r.lineTotal });
        const newBal = Math.round((Number(r.p.stock) - r.qty)*1000)/1000;
        await tx.update(products).set({ stock: newBal }).where(eq(products.id, r.p.id));
        await tx.insert(stockMoves).values({ storeId, productId:r.p.id, kind:"sale", qty:-r.qty, balanceAfter:newBal, ref:number, note:"", userId:session.uid });
      }
      return sale.id;
    });
    return NextResponse.json({ ok:true, url: `/invoices/${result}` });
  } catch (e:any) {
    const msg = e.message === "discount" ? "Discount exceeds subtotal" : e.message === "short" ? "Amount tendered is not enough" : "Insufficient stock";
    return NextResponse.json({ ok:false, error: msg }, { status:400 });
  }
}
