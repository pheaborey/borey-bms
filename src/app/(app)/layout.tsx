import { requireUser } from "@/lib/server";
import { AppShell } from "@/components/AppShell";
import { ensureBootstrap } from "@/lib/bootstrap";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await ensureBootstrap();
  const { user, settings, lang } = await requireUser();
  return <AppShell user={user} settings={settings} lang={lang}>{children}</AppShell>;
}
