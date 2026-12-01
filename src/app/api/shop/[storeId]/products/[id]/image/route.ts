import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { products } from "@/lib/db/schema";
import { ensureBootstrap } from "@/lib/bootstrap";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ storeId: string; id: string }> }) {
  await ensureBootstrap();
  const { storeId, id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) return new Response("Not found", { status: 404 });
  const [product] = await db().select({
    imageData: products.imageData,
    imageMime: products.imageMime,
  }).from(products).where(and(
    eq(products.id, id),
    eq(products.storeId, storeId),
    eq(products.active, true),
  ));
  if (!product?.imageData || !product.imageMime || !["image/png", "image/jpeg", "image/webp"].includes(product.imageMime)) {
    return new Response("Not found", { status: 404 });
  }
  return new Response(Buffer.from(product.imageData, "base64"), {
    headers: {
      "Content-Type": product.imageMime,
      "Cache-Control": "public, max-age=300, stale-while-revalidate=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
