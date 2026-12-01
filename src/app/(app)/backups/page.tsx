import { requireUser } from "@/lib/server";
import { PageHeader } from "@/components/PageHeader";
import { RestoreForm } from "./RestoreForm";

export const dynamic = "force-dynamic";

export default async function BackupsPage() {
  const { t } = await requireUser("backups");
  return <div>
    <PageHeader title={t("backups")} subtitle={t("backups_sub")} />
    <div className="grid md:grid-cols-2 gap-6">
      <div className="card p-6">
        <h2 className="font-medium mb-2">{t("backup_export")}</h2>
        <p className="text-sm text-[var(--muted)] mb-4">{t("backup_export_hint")}</p>
        <a href="/backups/export" className="btn btn-primary">{t("download_backup")}</a>
      </div>
      <div className="card p-6">
        <h2 className="font-medium mb-2">{t("backup_restore")}</h2>
        <p className="text-sm text-[var(--muted)] mb-4">{t("backup_restore_hint")}</p>
        <RestoreForm labels={{restore:t("restore_backup"), restored:t("backup_restored"), confirm:t("restore_confirm")}} />
      </div>
    </div>
  </div>;
}
