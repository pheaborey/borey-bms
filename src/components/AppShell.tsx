"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "./Icons";
import { NAV, PERMS } from "@/lib/config";
import { t, type Lang } from "@/lib/i18n";

export function AppShell({ children, user, settings, lang }: { children: React.ReactNode; user: any; settings: any; lang: Lang }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const canView = (perm: string) => {
    if (user.role === "admin") return true;
    const saved = user.perms?.[perm];
    if (saved) return !!saved.view;
    const p = (PERMS as any)[perm];
    return p ? p.view.includes(user.role) : false;
  };
  return (
    <div className="min-h-screen flex">
      <div className={`sidebar-overlay ${open ? "open" : ""}`} onClick={() => setOpen(false)} />
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-brand">
          <Link href="/dashboard" onClick={() => setOpen(false)}>
            <strong>BoreyBMS</strong>
            <em>{settings.company_name || "BoreyBMS"}</em>
          </Link>
        </div>
        <nav className="flex-1 overflow-y-auto pb-4">
          {NAV.map(g => {
            const items = g.items.filter(i => canView(i.key));
            if (!items.length) return null;
            return <div key={g.group}>
              <div className="nav-section">{t(lang, g.group)}</div>
              {items.map(i => {
                const active = path === i.href || path.startsWith(i.href + "/");
                return <Link key={i.key} href={i.href} className={`nav-link mx-2 ${active ? "active" : ""}`} onClick={() => setOpen(false)}>
                  <Icon name={i.icon} /> <span>{t(lang, i.key)}</span>
                </Link>;
              })}
            </div>;
          })}
        </nav>
        <div className="p-4 text-xs text-[var(--muted)] border-t border-[var(--border)]">{settings.company_name}</div>
      </aside>
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="topbar">
          <div className="flex items-center gap-3 min-w-0">
            <button className="btn btn-ghost mobile-menu-btn" onClick={() => setOpen(true)} aria-label="Menu"><Icon name="menu" /></button>
            <div className="min-w-0">
              <div className="font-semibold truncate">{settings.company_name}</div>
              <div className="text-xs text-[var(--muted)]">{t(lang, "app_name")}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 text-sm">
            <span className="hidden md:inline text-[var(--muted)]">{user.fullName}</span>
            <span className="badge">{t(lang, user.role)}</span>
            <form action="/logout" method="post"><button className="btn btn-ghost">{t(lang, "logout")}</button></form>
          </div>
        </header>
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
