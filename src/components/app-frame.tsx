"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Book02Icon,
  ChartLineData01Icon,
  Home01Icon,
  PlusIcon,
  Settings01Icon,
  TrophyIcon,
} from "@hugeicons/core-free-icons";

const NAV = [
  { href: "/", label: "Главная", icon: Home01Icon },
  { href: "/diary", label: "Дневник", icon: Book02Icon },
  { href: "/contests", label: "Турниры", icon: TrophyIcon },
  { href: "/stats", label: "Статистика", icon: ChartLineData01Icon },
  { href: "/settings", label: "Профиль", icon: Settings01Icon },
];

const FAB_ROUTES = ["/", "/diary", "/contests"];

function Logo() {
  return (
    <Link href="/" aria-label="На главную" className="flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/icons/icon-192.png"
        alt=""
        width={32}
        height={32}
        className="size-8 rounded-[9px]"
      />
    </Link>
  );
}

/** Дата в шапке — вместо статичного названия. Рендерится после монтирования,
 *  чтобы SSR и клиент не разошлись. */
function HeaderDate() {
  const [text, setText] = useState("");
  useEffect(() => {
    setText(
      new Date().toLocaleDateString("ru-RU", {
        weekday: "short",
        day: "numeric",
        month: "short",
      })
    );
  }, []);
  return (
    <span className="text-[13px] font-medium text-white/45 tabular-nums">{text}</span>
  );
}

function tabClass(active: boolean) {
  return [
    "flex flex-col items-center justify-center gap-0.5 px-1 pt-1.5 pb-1 text-[10px] font-medium transition-colors",
    active ? "text-accent" : "text-neutral-500 dark:text-neutral-400",
  ].join(" ");
}

export function AppFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const showFab = FAB_ROUTES.includes(pathname);

  return (
    <div className="relative flex min-h-dvh flex-col">
      {/* Шапка — плоская, без названия: логотип-котик и дата */}
      <header
        className="sticky top-0 z-40 border-b border-white/10 bg-[#0b0b0d]"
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
                      ? "bg-white font-semibold text-black"
                      : "text-white/55 hover:text-white",
                  ].join(" ")}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center md:ml-0">
            <HeaderDate />
          </div>
        </div>
      </header>

      {/* Контент */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 pb-36 md:pb-12">
        {children}
      </main>

      {/* Кнопка быстрой записи — поднята над таб-баром, чтобы не наезжать */}
      {showFab && (
        <div className="fixed right-4 z-40 bottom-[calc(84px+env(safe-area-inset-bottom,0px))] md:bottom-8">
          <Link
            href="/diary/new"
            aria-label="Быстро записать решённую задачу"
            className="grid size-14 place-items-center rounded-full bg-accent text-white shadow-lg shadow-accent/40 transition active:scale-95"
          >
            <HugeiconsIcon icon={PlusIcon} className="size-6" />
          </Link>
        </div>
      )}

      {/* Нижняя панель вкладок — iPhone, плоская */}
      <nav
        aria-label="Разделы"
        className="tabbar-safe fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0b0b0d] md:hidden"
      >
        <div className="grid h-16 grid-cols-5">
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
