import { requireUser } from "@/lib/server";
import { db } from "@/lib/db";
import { stores } from "@/lib/db/schema";
import { desc } from "drizzle-orm";
import { PageHeader } from "@/components/PageHeader";
import { CreateStoreForm } from "./CreateStoreForm";
import { openStore } from "./actions";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function StoresPage() {
  const { user, t } = await requireUser("stores");
  const rows = await db().select().from(stores).orderBy(desc(stores.createdAt));
  return <div>
    <PageHeader title={t("stores")} subtitle={t("stores_sub")} />
    <div className="card p-4 mb-6"><h2 className="font-medium mb-3">{t("create_store")}</h2><CreateStoreForm labels={{name:t("name"), create:t("create"), created:t("store_created")}} /></div>
    <div className="card"><div className="table-wrap"><table><thead><tr><th>{t("name")}</th><th>ID</th><th>{t("created_at")}</th><th></th></tr></thead><tbody>
      {rows.map(s => <tr key={s.id}><td className="font-medium">{s.name}{s.id===user.storeId && <span className="ml-2 badge badge-ok">{t("active")}</span>}</td><td className="text-[var(--muted)]">{s.id}</td><td>{s.createdAt ? new Date(s.createdAt).toLocaleString() : ""}</td><td className="text-right"><div className="flex justify-end gap-2"><Link href={`/shop/${encodeURIComponent(s.id)}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">View storefront</Link>{s.id!==user.storeId && <form action={openStore}><input type="hidden" name="store_id" value={s.id} /><button className="btn btn-ghost">{t("open")}</button></form>}</div></td></tr>)}
    </tbody></table></div></div>
  </div>;
}
