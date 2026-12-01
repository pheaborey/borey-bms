import { requireUser } from "@/lib/server"; import { db } from "@/lib/db"; import { products, customers, categories } from "@/lib/db/schema"; import { and, eq } from "drizzle-orm"; import { PageHeader } from "@/components/PageHeader"; import { PosClient } from "./PosClient";
export const dynamic="force-dynamic";
export default async function PosPage(){
  const { user, settings, t } = await requireUser("pos");
  const rows = await db().select({ id:products.id, name:products.name, sku:products.sku, price:products.price, stock:products.stock, categoryId:products.categoryId }).from(products).where(and(eq(products.storeId,user.storeId), eq(products.active,true)));
  const cats = await db().select().from(categories).where(eq(categories.storeId,user.storeId));
  const catMap = Object.fromEntries(cats.map(c=>[c.id,c.name]));
  const catalog = rows.map(r=>({ ...r, category: catMap[r.categoryId||0]||"" }));
  const cust = await db().select({id:customers.id, name:customers.name}).from(customers).where(eq(customers.storeId,user.storeId));
  return <div><PageHeader title={t("pos")} subtitle={t("pos_sub")} /><PosClient catalog={catalog} customers={cust} taxRate={Number(settings.tax_rate||0)} currency={settings.currency||"USD"} /></div>;
}
