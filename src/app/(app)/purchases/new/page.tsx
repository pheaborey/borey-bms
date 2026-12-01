import { requireUser } from "@/lib/server";
import { db } from "@/lib/db";
import { suppliers, products } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { PageHeader } from "@/components/PageHeader";
import { PurchaseForm } from "./PurchaseForm";

export const dynamic = "force-dynamic";

export default async function NewPurchasePage() {
  const { user, t } = await requireUser("purchases", true);
  const sups = await db().select({id:suppliers.id,name:suppliers.name}).from(suppliers).where(eq(suppliers.storeId, user.storeId)).orderBy(suppliers.name);
  const prods = await db().select({id:products.id,name:products.name,sku:products.sku,cost:products.cost}).from(products).where(and(eq(products.storeId,user.storeId), eq(products.active,true))).orderBy(products.name);
  const labels = { supplier:t("supplier"), date:t("date"), notes:t("notes"), items:t("items"), add_line:t("add_line"), product:t("product"), qty:t("qty"), cost:t("cost"), line_total:t("line_total"), total:t("total"), save:t("save"), select:t("select") };
  return <div>
    <PageHeader title={t("new_purchase")} subtitle={t("purchases_sub")} />
    <PurchaseForm suppliers={sups} products={prods.map(p=>({...p,cost:Number(p.cost)}))} labels={labels} today={new Date().toISOString().slice(0,10)} />
  </div>;
}
