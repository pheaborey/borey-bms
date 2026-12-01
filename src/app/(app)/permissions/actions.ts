"use server";
import { db } from "@/lib/db";
import { rolePermissions } from "@/lib/db/schema";
import { sql } from "drizzle-orm";
import { requireUser } from "@/lib/server";
import { NAV } from "@/lib/config";
import { revalidatePath } from "next/cache";

type SavePermissionsState = { ok: boolean } | null;

export async function savePermissions(_: SavePermissionsState, formData: FormData): Promise<SavePermissionsState> {
  const { user } = await requireUser("permissions", true);
  const roles = ["manager","cashier","staff"];
  const perms = new Set<string>();
  for (const group of NAV) for (const item of group.items) if (item.key !== "permissions") perms.add(item.key);
  const permissionRows = roles.flatMap(role =>
    [...perms].map(perm => {
      const view = formData.get(`perm__${role}__${perm}__view`) === "1";
      const write = view && formData.get(`perm__${role}__${perm}__write`) === "1";
      return { storeId: user.storeId, role, perm, canView: view, canWrite: write };
    }),
  );
  await db().insert(rolePermissions).values(permissionRows).onConflictDoUpdate({
    target: [rolePermissions.storeId, rolePermissions.role, rolePermissions.perm],
    set: { canView: sql`excluded.can_view`, canWrite: sql`excluded.can_write` },
  });
  revalidatePath("/permissions");
  return { ok: true };
}
