import { requireUser } from "@/lib/server";
import { db } from "@/lib/db";
import { rolePermissions } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { NAV, PERMS } from "@/lib/config";
import { PageHeader } from "@/components/PageHeader";
import { PermissionsForm } from "./PermissionsForm";

export const dynamic = "force-dynamic";

export default async function PermissionsPage() {
  const { user, t } = await requireUser("permissions");
  const roles = ["manager","cashier","staff"];
  const saved = await db().select().from(rolePermissions).where(eq(rolePermissions.storeId, user.storeId));
  const lookup = new Map(saved.map(r => [`${r.role}:${r.perm}`, r]));
  const groups = NAV.map(g => ({
    group: g.group,
    items: g.items.filter(i => i.key !== "permissions").map(item => {
      const access: Record<string,{view:boolean;write:boolean}> = {};
      for (const role of roles) {
        const row = lookup.get(`${role}:${item.key}`);
        const def = (PERMS as any)[item.key];
        access[role] = row ? { view: row.canView, write: row.canWrite } : { view: def?.view?.includes(role) ?? false, write: def?.write?.includes(role) ?? false };
      }
      return { key: item.key, label: item.key, access };
    })
  })).filter(g => g.items.length);
  const labels: Record<string,string> = { saved:t("permissions_saved"), save:t("save"), permission:t("permission"), view:t("view"), write:t("write"), manager:t("manager"), cashier:t("cashier"), staff:t("staff") };
  for (const g of NAV) { labels[g.group]=t(g.group); for (const i of g.items) labels[i.key]=t(i.key); }
  return <div><PageHeader title={t("permissions")} subtitle={t("permissions_sub")} /><PermissionsForm groups={groups} roles={roles} labels={labels} /></div>;
}
