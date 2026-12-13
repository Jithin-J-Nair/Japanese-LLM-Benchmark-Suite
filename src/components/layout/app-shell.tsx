"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  LayoutDashboard,
  FlaskConical,
  History,
  Cpu,
  LibraryBig,
  BookOpenText,
  TerminalSquare,
  Settings,
  GitCompare,
} from "lucide-react";
import { cn } from "@/components/ui";
import { useLanguage } from "@/context/LanguageContext";
import { LanguageSelector } from "@/components/language-selector";
import type { I18nKey } from "@/i18n";

const NAV: { href: string; labelKey: I18nKey; subKey: I18nKey; icon: typeof LayoutDashboard }[] = [
  { href: "/", labelKey: "nav_dashboard", subKey: "nav_sub_overview", icon: LayoutDashboard },
  { href: "/benchmarks/new", labelKey: "nav_new_benchmark", subKey: "nav_sub_run", icon: FlaskConical },
  { href: "/runs", labelKey: "nav_runs", subKey: "nav_sub_runs", icon: History },
  { href: "/runs/compare", labelKey: "nav_compare", subKey: "nav_sub_runs", icon: GitCompare },
  { href: "/models", labelKey: "nav_models", subKey: "nav_sub_models", icon: Cpu },
  { href: "/datasets", labelKey: "nav_datasets", subKey: "nav_sub_assets", icon: LibraryBig },
  { href: "/docs", labelKey: "nav_docs", subKey: "nav_sub_docs", icon: BookOpenText },
  { href: "/settings", labelKey: "nav_settings", subKey: "nav_sub_settings", icon: Settings },
];

function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-3">
      <span className="grid size-10 place-items-center rounded-[4px] bg-accent text-[17px] font-semibold text-shell transition-transform duration-150 group-hover:scale-[1.03]">
        評
      </span>
      <span className="leading-tight">
        <span className="display block text-[15px] text-white">LLM-JP-Bench</span>
        <span className="mt-0.5 block text-[10.5px] font-medium tracking-[0.08em] text-white/40 uppercase">
          Japanese Eval
        </span>
      </span>
    </Link>
  );
}

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/runs") return pathname === "/runs" || /^\/runs\/[^/]+$/.test(pathname);
  if (href === "/runs/compare") return pathname.startsWith("/runs/compare");
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { t } = useLanguage();
  return (
    <nav className="flex flex-1 flex-col gap-0.5" aria-label="Primary">
      {NAV.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            data-active={active}
            className={cn(
              "nav-rail group flex items-center gap-3 rounded-[4px] px-3 py-2.5 text-[13px] font-semibold transition-colors",
              active
                ? "bg-white/[0.07] text-white"
                : "text-white/50 hover:bg-white/[0.04] hover:text-white/90",
            )}
          >
            <Icon
              size={16}
              className={cn(
                "shrink-0 transition-colors",
                active ? "text-accent" : "text-white/30 group-hover:text-white/65",
              )}
              strokeWidth={2.1}
            />
            <span className="flex-1 tracking-tight">{t(item.labelKey)}</span>
            <span
              className={cn(
                "hidden text-[10px] font-medium tracking-wide xl:inline",
                active ? "text-white/45" : "text-white/20",
              )}
            >
              {t(item.subKey)}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  return (
    <div className="min-h-screen lg:pl-[272px]">
      <aside className="shell-grain fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col gap-6 border-r border-white/[0.06] bg-shell px-4 py-7 lg:flex">
        <div className="flex items-start justify-between gap-2 px-1">
          <div className="min-w-0 flex-1">
            <Logo />
          </div>
          <LanguageSelector />
        </div>
        <NavLinks />
        <div className="rounded-[4px] border border-white/10 bg-shell-2/80 p-3.5">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-white/90">
            <TerminalSquare size={13} className="text-accent" />
            {t("layout_sandbox_title")}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-white/40">
            {t("layout_sandbox_desc")}
          </p>
        </div>
        <div className="px-1 font-mono text-[10px] tracking-wider text-white/25 uppercase">
          {t("layout_version_label")}
        </div>
      </aside>

      <header className="shell-grain sticky top-0 z-40 border-b border-white/10 bg-shell lg:hidden">
        <div className="flex items-center justify-between px-4 py-3.5">
          <Logo />
          <LanguageSelector />
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2.5" aria-label="Mobile">
          {NAV.map((item) => (
            <MobileLink key={item.href} href={item.href} labelKey={item.labelKey} />
          ))}
        </nav>
      </header>

      <main
        id="top"
        className="page-enter mx-auto w-full max-w-[1280px] px-4 py-7 sm:px-7 lg:px-10 lg:py-10"
      >
        {children}
      </main>
    </div>
  );
}

function MobileLink({ href, labelKey }: { href: string; labelKey: I18nKey }) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const active = isActive(pathname, href);
  return (
    <Link
      href={href}
      className={cn(
        "whitespace-nowrap rounded-[4px] px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors",
        active ? "bg-white/10 text-white" : "text-white/55 hover:bg-white/10 hover:text-white",
      )}
    >
      {t(labelKey)}
    </Link>
  );
}
