"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Book02Icon,
  ChartLineData01Icon,
  Home01Icon,
  PlusIcon,
  Settings01Icon,
  TrophyIcon,
} from "@hugeicons/core-free-icons";
import { GlassButton } from "@/components/liquid-glass";
import { useProfile } from "@/lib/use-profile";

const NAV = [
  { href: "/", label: "Главная", icon: Home01Icon },
  { href: "/diary", label: "Дневник", icon: Book02Icon },
  { href: "/contests", label: "Турниры", icon: TrophyIcon },
  { href: "/stats", label: "Статистика", icon: ChartLineData01Icon },
];

const FAB_ROUTES = ["/", "/diary", "/contests"];

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="На главную">
      <span
        aria-hidden
        className="grid size-8 place-items-center rounded-[10px] bg-gradient-to-br from-sky-500 to-fuchsia-500 font-mono text-[11px] font-bold text-white shadow-md shadow-sky-500/30"
      >
        {"</>"}
      </span>
      <span className="text-[15px] font-semibold tracking-tight">ВсОШ Дневник</span>
    </Link>
  );
}

function tabClass(active: boolean) {
  return [
    "flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 pt-1.5 pb-1 text-[10px] font-medium transition-colors",
    active
      ? "text-blue-600 dark:text-blue-400"
      : "text-neutral-500 dark:text-neutral-400",
  ].join(" ");
}

export function AppFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { profile } = useProfile();
  const showFab = FAB_ROUTES.includes(pathname);

  return (
    <div className="relative flex min-h-dvh flex-col">
      {/* Шапка */}
      <header className="sticky top-0 z-40 border-b border-black/5 bg-white/70 backdrop-blur-xl dark:border-white/10 dark:bg-black/40"
        style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
      >
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-3 px-4">
          <Logo />

          {/* Навигация на десктопе */}
          <nav className="mx-auto hidden items-center gap-1 md:flex" aria-label="Разделы">
            {NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={[
                    "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-white text-neutral-900 shadow-sm dark:bg-white/15 dark:text-white"
                      : "text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white",
                  ].join(" ")}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-3 md:ml-0">
            {profile && (
              <span className="hidden text-sm font-medium text-neutral-600 dark:text-neutral-300 sm:block">
                {profile.nickname}
              </span>
            )}
            <Link
              href="/settings"
              aria-label="Настройки"
              className={[
                "grid size-9 place-items-center rounded-full transition-colors",
                pathname === "/settings"
                  ? "bg-white text-blue-600 shadow-sm dark:bg-white/15 dark:text-blue-400"
                  : "text-neutral-500 hover:bg-white/60 dark:text-neutral-400 dark:hover:bg-white/10",
              ].join(" ")}
            >
              <HugeiconsIcon icon={Settings01Icon} className="size-5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Контент */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-36 pt-5 md:pb-12">
        {children}
      </main>

      {/* Плавающая стеклянная кнопка быстрой записи */}
      {showFab && (
        <div className="fixed right-4 bottom-24 z-40 md:bottom-8">
          <GlassButton
            asChild
            size="lg"
            material="tinted"
            aria-label="Быстро записать решённую задачу"
            className="size-14 rounded-full bg-blue-600 !px-0 text-white shadow-lg shadow-blue-600/40"
          >
            <Link href="/diary/new">
              <HugeiconsIcon icon={PlusIcon} />
            </Link>
          </GlassButton>
        </div>
      )}

      {/* Нижняя панель вкладок — iPhone */}
      <nav
        aria-label="Разделы"
        className="tabbar-safe fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/80 backdrop-blur-2xl dark:border-white/10 dark:bg-black/60 md:hidden"
      >
        <div className="grid h-16 grid-cols-4">
          {NAV.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className={tabClass(active)}>
                <HugeiconsIcon icon={Icon} className="size-6" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
