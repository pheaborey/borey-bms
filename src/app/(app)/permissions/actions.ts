"use server";
import { db } from "@/lib/db";
import { rolePermissions } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { requireUser } from "@/lib/server";
import { NAV } from "@/lib/config";
import { revalidatePath } from "next/cache";

export async function savePermissions(_: any, formData: FormData) {
  const { user } = await requireUser("permissions", true);
  const roles = ["manager","cashier","staff"];
  const perms = new Set<string>();
  for (const group of NAV) for (const item of group.items) if (item.key !== "permissions") perms.add(item.key);
  await db().transaction(async (tx) => {
    for (const role of roles) {
      for (const perm of perms) {
        const view = formData.get(`perm__${role}__${perm}__view`) === "1";
        const write = view && formData.get(`perm__${role}__${perm}__write`) === "1";
        await tx.insert(rolePermissions).values({ storeId: user.storeId, role, perm, canView: view, canWrite: write }).onConflictDoUpdate({
          target: [rolePermissions.storeId, rolePermissions.role, rolePermissions.perm],
          set: { canView: view, canWrite: write },
        });
      }
    }
  });
  revalidatePath("/permissions");
  return { ok: true };
}
