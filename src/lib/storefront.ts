import "server-only";
import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories, customers, products, stores } from "@/lib/db/schema";
import { getStorefrontSession } from "@/lib/auth";
import { ensureBootstrap } from "@/lib/bootstrap";
import { getSettings } from "@/lib/server";

export async function getStorefrontStore(storeId: string) {
  await ensureBootstrap();
  const [store] = await db().select().from(stores).where(eq(stores.id, storeId));
  if (!store) return null;
  const settings = await getSettings(storeId);
  return { store, settings };
}

export async function getStorefrontCustomer(storeId: string) {
  const session = await getStorefrontSession();
  if (!session || session.storeId !== storeId) return null;
  const [customer] = await db().select({
    id: customers.id,
    name: customers.name,
    email: customers.email,
    phone: customers.phone,
    address: customers.address,
  }).from(customers).where(and(
    eq(customers.id, session.customerId),
    eq(customers.storeId, storeId),
    isNotNull(customers.passwordHash),
  ));
  return customer || null;
}

export async function getStorefrontCatalog(storeId: string) {
  const rows = await db().select({
    id: products.id,
    sku: products.sku,
    name: products.name,
    description: products.description,
    price: products.price,
    stock: products.stock,
    imageMime: products.imageMime,
    category: categories.name,
  }).from(products).leftJoin(categories, and(
    eq(products.categoryId, categories.id),
    eq(categories.storeId, storeId),
  )).where(and(eq(products.storeId, storeId), eq(products.active, true))).orderBy(products.name);

  const names = Array.from(new Set(rows.map(row => row.category).filter((name): name is string => !!name)));
  return {
    products: rows.map(({ stock, imageMime, ...product }) => ({
      ...product,
      available: Number(stock) > 0,
      hasImage: !!imageMime,
    })),
    categories: names,
  };
}
