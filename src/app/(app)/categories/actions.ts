"use server";
import { db } from "@/lib/db";
import { categories } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { requireUser } from "@/lib/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function saveCategory(_: any, formData: FormData) {
  const { user } = await requireUser("categories", true);
  const id = Number(formData.get("id") || 0);
  const name = String(formData.get("name") || "").trim();
  const description = String(formData.get("description") || "").trim();
  if (!name) return { error: "Name is required." };
  try {
    if (id) {
      await db().update(categories).set({ name, description }).where(and(eq(categories.id, id), eq(categories.storeId, user.storeId)));
    } else {
      await db().insert(categories).values({ storeId: user.storeId, name, description });
    }
  } catch { return { error: "Could not save (duplicate name?)." }; }
  revalidatePath("/categories"); redirect("/categories");
}

export async function deleteCategory(formData: FormData) {
  const { user } = await requireUser("categories", true);
  const id = Number(formData.get("id") || 0);
  await db().delete(categories).where(and(eq(categories.id, id), eq(categories.storeId, user.storeId)));
  revalidatePath("/categories");
}
