import { db } from "@/lib/db"; import { products } from "@/lib/db/schema"; import { eq } from "drizzle-orm"; import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });
  const id = Number((await params).id);
  const [row] = await db().select({ imageData: products.imageData, imageMime: products.imageMime, storeId: products.storeId }).from(products).where(eq(products.id, id));
  if (!row || !row.imageData || !row.imageMime || row.storeId !== session.storeId) return new Response("Not found", { status: 404 });
  const buf = Buffer.from(row.imageData, "base64");
  return new Response(buf, { headers: { "Content-Type": row.imageMime, "Cache-Control": "private, max-age=60" } });
}
