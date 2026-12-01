import { notFound } from "next/navigation";
import { StorefrontClient } from "./StorefrontClient";
import { getStorefrontCatalog, getStorefrontCustomer, getStorefrontStore } from "@/lib/storefront";

export const dynamic = "force-dynamic";

export default async function StorefrontPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const shop = await getStorefrontStore(storeId);
  if (!shop) notFound();
  const [catalog, shopper] = await Promise.all([
    getStorefrontCatalog(storeId),
    getStorefrontCustomer(storeId),
  ]);
  return <StorefrontClient
    storeId={storeId}
    storeName={shop.store.name}
    settings={{
      company_name: shop.settings.company_name || shop.store.name,
      company_address: shop.settings.company_address || "",
      company_phone: shop.settings.company_phone || "",
      company_email: shop.settings.company_email || "",
      currency: shop.settings.currency || "USD",
      tax_rate: shop.settings.tax_rate || "0",
    }}
    products={catalog.products}
    categories={catalog.categories}
    shopper={shopper}
  />;
}
