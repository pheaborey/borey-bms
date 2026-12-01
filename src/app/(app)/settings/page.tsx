import { requireUser } from "@/lib/server";
import { PageHeader } from "@/components/PageHeader";
import { SettingsForm } from "./SettingsForm";
export const dynamic = "force-dynamic";
export default async function SettingsPage() {
  const { settings, t } = await requireUser("settings");
  return <div><PageHeader title={t("settings")} subtitle={t("settings_sub")} /><SettingsForm settings={settings} /></div>;
}
