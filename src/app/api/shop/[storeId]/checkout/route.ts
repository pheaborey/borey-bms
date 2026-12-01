import { randomUUID } from "crypto";
import { and, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { customers, products, sales, saleItems, settings as settingsTable, stores } from "@/lib/db/schema";
import { getStorefrontSession } from "@/lib/auth";
import { ensureBootstrap } from "@/lib/bootstrap";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export const dynamic = "force-dynamic";

export async function POST(request: Request, { params }: { params: Promise<{ storeId: string }> }) {
  await ensureBootstrap();
  const { storeId } = await params;
  const [store] = await db().select({ id: stores.id }).from(stores).where(eq(stores.id, storeId));
  if (!store) return NextResponse.json({ ok: false, error: "This store could not be found." }, { status: 404 });

  const body: unknown = await request.json().catch(() => null);
  if (!isRecord(body) || !Array.isArray(body.lines) || !body.lines.length || body.lines.length > 50) {
    return NextResponse.json({ ok: false, error: "Your cart is empty or invalid." }, { status: 400 });
  }

  const quantities = new Map<number, number>();
  for (const rawLine of body.lines) {
    if (!isRecord(rawLine)) return NextResponse.json({ ok: false, error: "Your cart contains an invalid item." }, { status: 400 });
    const productId = rawLine.productId;
    const qty = rawLine.qty;
    if (typeof productId !== "number" || !Number.isSafeInteger(productId) || productId < 1 ||
        typeof qty !== "number" || !Number.isFinite(qty) || qty <= 0 || qty > 10000) {
      return NextResponse.json({ ok: false, error: "Your cart contains an invalid quantity." }, { status: 400 });
    }
    const combined = (quantities.get(productId) || 0) + qty;
    if (combined > 10000) return NextResponse.json({ ok: false, error: "The requested quantity is too large." }, { status: 400 });
    quantities.set(productId, combined);
  }

  const productIds = [...quantities.keys()];
  const rows = await db().select({
    id: products.id,
    name: products.name,
    price: products.price,
    cost: products.cost,
    stock: products.stock,
  }).from(products).where(and(
    eq(products.storeId, storeId),
    eq(products.active, true),
    inArray(products.id, productIds),
  ));
  if (rows.length !== productIds.length) {
    return NextResponse.json({ ok: false, error: "One or more products are no longer available." }, { status: 409 });
  }

  const resolved: { id: number; name: string; price: number; cost: number; stock: number; qty: number }[] = [];
  for (const product of rows) {
    const qty = quantities.get(product.id);
    if (qty === undefined) return NextResponse.json({ ok: false, error: "Your cart contains an invalid item." }, { status: 400 });
    if (qty > Number(product.stock)) {
      return NextResponse.json({ ok: false, error: `${product.name} does not have enough stock for this order.` }, { status: 409 });
    }
    resolved.push({ ...product, qty });
  }

  const submittedCustomer = isRecord(body.customer) ? body.customer : {};
  const session = await getStorefrontSession();
  const [accountCustomer] = session?.storeId === storeId
    ? await db().select({
      id: customers.id,
      name: customers.name,
      email: customers.email,
      phone: customers.phone,
      address: customers.address,
    }).from(customers).where(and(
      eq(customers.id, session.customerId),
      eq(customers.storeId, storeId),
      isNotNull(customers.passwordHash),
    ))
    : [];
  const name = text(submittedCustomer.name) || accountCustomer?.name || "";
  const email = (text(submittedCustomer.email) || accountCustomer?.email || "").toLowerCase();
  const phone = text(submittedCustomer.phone) || accountCustomer?.phone || "";
  const address = text(submittedCustomer.address) || accountCustomer?.address || "";
  if (!name || !phone || !address) {
    return NextResponse.json({ ok: false, error: "Enter your name, phone number, and delivery address." }, { status: 400 });
  }
  if (name.length > 120 || email.length > 254 || phone.length > 40 || address.length > 300) {
    return NextResponse.json({ ok: false, error: "One or more contact details are too long." }, { status: 400 });
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "Enter a valid email address." }, { status: 400 });
  }

  const [taxSetting] = await db().select({ value: settingsTable.value }).from(settingsTable).where(and(
    eq(settingsTable.storeId, storeId),
    eq(settingsTable.key, "tax_rate"),
  ));
  const parsedTaxRate = Number(taxSetting?.value || 0);
  const taxRate = Number.isFinite(parsedTaxRate) ? Math.min(100, Math.max(0, parsedTaxRate)) : 0;
  const subtotal = Math.round(resolved.reduce((sum, product) => sum + Number(product.price) * product.qty, 0) * 100) / 100;
  const tax = Math.round(subtotal * taxRate) / 100;
  const total = Math.round((subtotal + tax) * 100) / 100;
  const orderNumber = `WEB-${randomUUID().toUpperCase()}`;
  const customerCode = accountCustomer ? "" : `WEB-${randomUUID()}`;
  const saleId = sql`(select ${sales.id} from ${sales} where ${sales.storeId} = ${storeId} and ${sales.number} = ${orderNumber})`;
  const customerId = accountCustomer
    ? accountCustomer.id
    : sql`(select ${customers.id} from ${customers} where ${customers.storeId} = ${storeId} and ${customers.code} = ${customerCode})`;
  const deliveryNote = [
    "Website order — pay on delivery or at pickup",
    `Delivery for: ${name}`,
    `Delivery to: ${address}`,
    `Phone: ${phone}`,
    email ? `Email: ${email}` : "",
  ].filter(Boolean).join("\n");
  const orderItems = resolved.map(product => {
    return {
      storeId,
      saleId,
      productId: product.id,
      name: product.name,
      qty: product.qty,
      price: Number(product.price),
      cost: Number(product.cost),
      lineTotal: Math.round(Number(product.price) * product.qty * 100) / 100,
    };
  });
  const saleInsert = db().insert(sales).values({
    storeId,
    number: orderNumber,
    customerId,
    status: "pending",
    fulfillmentStatus: "pending",
    saleDate: new Date().toISOString().slice(0, 10),
    subtotal,
    discount: 0,
    taxRate,
    tax,
    total,
    paid: 0,
    changeDue: 0,
    paymentMethod: "cash",
    notes: deliveryNote,
    userId: null,
  });
  const itemsInsert = db().insert(saleItems).values(orderItems);

  if (customerCode) {
    await db().batch([
      db().insert(customers).values({
        storeId,
        code: customerCode,
        name,
        email: email || null,
        phone,
        address,
      }),
      saleInsert,
      itemsInsert,
    ]);
  } else {
    await db().batch([saleInsert, itemsInsert]);
  }

  return NextResponse.json({ ok: true, orderNumber });
}
