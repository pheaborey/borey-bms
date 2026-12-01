"use server";
import { db } from "@/lib/db"; import { products, categories, stockMoves } from "@/lib/db/schema"; import { and, eq, sql } from "drizzle-orm";
import { requireUser } from "@/lib/server"; import { revalidatePath } from "next/cache"; import { redirect } from "next/navigation";

export async function saveProduct(_: any, formData: FormData) {
  const { user } = await requireUser("products", true);
  const id = Number(formData.get("id")||0);
  const name = String(formData.get("name")||"").trim();
  if (!name) return { error: "Name is required." };
  let sku = String(formData.get("sku")||"").trim();
  const categoryId = Number(formData.get("category_id")||0) || null;
  const cost = Number(formData.get("cost")||0);
  const price = Number(formData.get("price")||0);
  const unit = String(formData.get("unit")||"pcs").trim() || "pcs";
  const reorderLevel = Number(formData.get("reorder_level")||0);
  const description = String(formData.get("description")||"").trim();
  const active = formData.get("active") === "1";
  const openingStock = Number(formData.get("opening_stock")||0);
  const removeImage = formData.get("remove_product_image") === "1";

  let imageData: string | null | undefined = undefined;
  let imageMime: string | null | undefined = undefined;
  const file = formData.get("product_image");
  if (file instanceof File && file.size > 0) {
    if (file.size > 5 * 1024 * 1024) return { error: "Image must be 5MB or smaller." };
    const buf = Buffer.from(await file.arrayBuffer());
    const mime = file.type;
    if (!["image/png","image/jpeg","image/webp"].includes(mime)) return { error: "Invalid image type." };
    imageData = buf.toString("base64");
    imageMime = mime;
  } else if (removeImage) { imageData = null; imageMime = null; }

  try {
    if (id) {
      const patch: any = { name, sku: sku || undefined, categoryId, cost, price, unit, reorderLevel, description, active };
      if (!sku) delete patch.sku;
      if (imageData !== undefined) { patch.imageData = imageData; patch.imageMime = imageMime; }
      if (!patch.sku) patch.sku = (await db().select({sku:products.sku}).from(products).where(and(eq(products.id,id),eq(products.storeId,user.storeId))))[0]?.sku;
      await db().update(products).set(patch).where(and(eq(products.id,id),eq(products.storeId,user.storeId)));
    } else {
      if (!sku) sku = `SKU-${Date.now().toString().slice(-6)}`;
      const [row] = await db().insert(products).values({ storeId:user.storeId, name, sku, categoryId, cost, price, unit, reorderLevel, description, active, imageData: imageData ?? null, imageMime: imageMime ?? null, stock: 0 }).returning({ id: products.id });
      if (openingStock > 0) {
        await db().update(products).set({ stock: openingStock }).where(eq(products.id, row.id));
        await db().insert(stockMoves).values({ storeId:user.storeId, productId: row.id, kind:"opening", qty: openingStock, balanceAfter: openingStock, ref:"OPEN", note:"Opening balance", userId:user.id });
      }
    }
  } catch (e:any) { return { error: "Could not save product (SKU may be duplicate)." }; }
  revalidatePath("/products"); redirect("/products");
}

export async function deleteProduct(formData: FormData) {
  const { user } = await requireUser("products", true);
  const id = Number(formData.get("id")||0);
  // soft-deactivate if referenced; for simplicity just deactivate
  await db().update(products).set({ active: false }).where(and(eq(products.id,id), eq(products.storeId,user.storeId)));
  revalidatePath("/products");
}
