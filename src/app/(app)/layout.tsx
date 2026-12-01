import { requireUser } from "@/lib/server";
import { AppShell } from "@/components/AppShell";
import { ensureBootstrap } from "@/lib/bootstrap";
import { redirect } from "next/navigation";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  let bootFailed = false;
  try {
    await ensureBootstrap();
  } catch {
    bootFailed = true;
  }
  if (bootFailed) redirect("/setup");

  const { user, settings, lang } = await requireUser();
  return <AppShell user={user} settings={settings} lang={lang}>{children}</AppShell>;
}
