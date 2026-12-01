import { requireUser, fmtMoney } from "@/lib/server";
import { db } from "@/lib/db";
import { products, categories } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { PageHeader } from "@/components/PageHeader";
import { PrintButton } from "@/components/PrintButton";

export const dynamic = "force-dynamic";

export default async function CataloguePage() {
  const { user, settings, t } = await requireUser("products");
  const rows = await db().select({ id: products.id, name: products.name, sku: products.sku, price: products.price, imageMime: products.imageMime, category: categories.name })
    .from(products).leftJoin(categories, and(eq(products.categoryId, categories.id), eq(categories.storeId, user.storeId)))
    .where(and(eq(products.storeId, user.storeId), eq(products.active, true))).orderBy(products.name);
  return <div>
    <div className="print:hidden"><PageHeader title={t("catalogue")} actions={<PrintButton label={t("print")} />} /></div>
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {rows.map(p => <div key={p.id} className="card overflow-hidden">
        <div className="aspect-square bg-[var(--muted-bg)] flex items-center justify-center overflow-hidden">
          {p.imageMime ? <img src={`/api/products/${p.id}/image`} alt={p.name} className="w-full h-full object-cover" /> : <span className="text-4xl text-[var(--muted)]">📦</span>}
        </div>
        <div className="p-3">
          <div className="font-medium truncate">{p.name}</div>
          <div className="text-xs text-[var(--muted)]">{p.sku}{p.category ? ` · ${p.category}` : ""}</div>
          <div className="mt-1 font-semibold">{fmtMoney(p.price, settings)}</div>
        </div>
      </div>)}
      {!rows.length && <div className="text-[var(--muted)]">{t("no_results")}</div>}
    </div>
  </div>;
}
