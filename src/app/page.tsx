"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  AlarmClockIcon,
  ArrowRight01Icon,
  Book02Icon,
  FlameIcon,
  Target01Icon,
  TrophyIcon,
} from "@hugeicons/core-free-icons";
import { GlassButton, GlassCard } from "@/components/liquid-glass";
import { AppFrame } from "@/components/app-frame";
import { ProblemRowItem } from "@/components/problem-row";
import { Heatmap } from "@/components/heatmap";
import { createClient } from "@/lib/supabase/client";
import { useProfile } from "@/lib/use-profile";
import type { EventRow, ProblemRow } from "@/lib/types";
import { EVENT_KIND_LABELS } from "@/lib/types";
import {
  activeTour,
  calcStreak,
  formatTimeLeft,
  solvedThisWeek,
} from "@/lib/stats";

/** Кольцо прогресса: conic-gradient с вырезанной серединой (чистый CSS). */
function Ring({ value, children }: { value: number; children: React.ReactNode }) {
  const pct = Math.max(0, Math.min(1, value));
  const hole =
    "radial-gradient(farthest-side, transparent calc(100% - 10px), #000 calc(100% - 9px))";
  return (
    <span className="relative grid size-24 place-items-center">
      <span
        aria-hidden
        className="absolute inset-0 rounded-full"
        style={{
          background: `conic-gradient(#ffffff ${pct * 100}%, rgba(255,255,255,0.16) 0)`,
          maskImage: hole,
          WebkitMaskImage: hole,
        }}
      />
      <span className="relative text-center text-lg font-bold tabular-nums">{children}</span>
    </span>
  );
}

function TourCountdown({ endsAt, onDone }: { endsAt: string; onDone: () => void }) {
  const [left, setLeft] = useState(() => formatTimeLeft(endsAt));

  useEffect(() => {
    const id = setInterval(() => setLeft(formatTimeLeft(endsAt)), 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  useEffect(() => {
    if (left === "0:00:00") onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  return (
    <div className="panel mb-5 flex items-center gap-4 p-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent/15 text-accent">
        <HugeiconsIcon icon={AlarmClockIcon} className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">Виртуальный тур ВсОШ идёт</p>
        <p className="muted text-xs">Осталось до конца (5 часов)</p>
      </div>
      <span className="text-2xl font-bold tabular-nums text-accent">
        {left}
      </span>
      <Link
        href="/contests"
        className="muted shrink-0 text-sm font-medium hover:text-accent"
      >
        Завершить →
      </Link>
    </div>
  );
}

export default function DashboardPage() {
  const supabase = createClient();
  const { profile, loading: profileLoading } = useProfile();
  const [problems, setProblems] = useState<ProblemRow[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setDataLoading(false);
      return;
    }
    const [p, e] = await Promise.all([
      supabase
        .from("problems")
        .select("*")
        .eq("user_id", user.id)
        .order("solved_at", { ascending: false })
        .limit(500),
      supabase
        .from("events")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false })
        .limit(20),
    ]);
    setProblems((p.data as ProblemRow[]) ?? []);
    setEvents((e.data as EventRow[]) ?? []);
    setDataLoading(false);
  }, [supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  const loading = profileLoading || dataLoading;
  // Ручной дневник: стрик, цель и список — только то, что добавлено вручную.
  // Импорт с Codeforces учитывается в статистике, но не здесь.
  const manual = problems.filter((p) => !p.imported);
  const streak = calcStreak(manual.map((p) => p.solved_at));
  const week = solvedThisWeek(manual);
  const goal = profile?.goal ?? 300;
  const tour = activeTour(events);
  const recent = manual.slice(0, 6);
  const recentEvents = events.filter((e) => !e.is_active).slice(0, 4);

  const today = mounted
    ? new Date().toLocaleDateString("ru-RU", {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    : "";

  const hour = new Date().getHours();
  const greeting =
    hour < 5 ? "Доброй ночи" : hour < 12 ? "Доброе утро" : hour < 18 ? "Добрый день" : "Добрый вечер";

  return (
    <AppFrame>
      {/* Приветствие */}
      <div className="mb-6">
        <p className="muted text-sm font-medium capitalize">{today}</p>
        <h1 className="page-title mt-1">
          {mounted ? greeting : "Привет"}, {profile?.nickname ?? "…"}
        </h1>
      </div>

      {tour && <TourCountdown endsAt={tour.ends_at!} onDone={load} />}

      {loading && <p className="muted text-sm">Загружаю прогресс…</p>}

      {!loading && (
        <>
          {/* Главные виджеты на стекле */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <GlassCard className="flex items-center gap-4 p-4 sm:col-span-1">
              <Ring value={goal ? manual.length / goal : 0}>
                {manual.length}
                <span className="block text-[10px] font-medium opacity-60">из {goal}</span>
              </Ring>
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  <HugeiconsIcon icon={Target01Icon} className="size-4 text-white/70" />
                  К ВсОШ
                </p>
                <p className="muted mt-1 text-xs leading-snug">
                  Задач решено
                  <br />всего в дневнике
                </p>
              </div>
            </GlassCard>

            <GlassCard className="flex flex-col justify-center p-4">
              <p className="flex items-center gap-2 text-3xl font-bold tabular-nums">
                <HugeiconsIcon
                  icon={FlameIcon}
                  className="size-7 text-white/85 fill-white/85"
                />
                {streak}
              </p>
              <p className="muted mt-1 text-xs font-medium">
                {streak === 1 ? "день подряд" : "дней подряд"} · стрик
              </p>
            </GlassCard>

            <GlassCard className="flex flex-col justify-center p-4">
              <p className="text-3xl font-bold tabular-nums">
                {week}
                <span className="ml-1.5 text-base font-medium opacity-50">за 7 дней</span>
              </p>
              <p className="muted mt-1 text-xs font-medium">решено задач</p>
            </GlassCard>
          </div>

          {/* Активность по дням */}
          <section className="panel mt-4 p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold">Решённые задачи по дням</h2>
              <span className="muted flex items-center gap-1.5 text-[11px]">
                меньше
                <span className="size-2.5 rounded-[3px] bg-white/[0.07]" />
                <span className="size-2.5 rounded-[3px] bg-white/30" />
                <span className="size-2.5 rounded-[3px] bg-white/60" />
                <span className="size-2.5 rounded-[3px] bg-white" />
                больше
              </span>
            </div>
            <Heatmap dates={manual.map((p) => p.solved_at)} />
          </section>

          {/* Последние задачи */}
          <section className="mt-5">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <HugeiconsIcon icon={Book02Icon} className="size-5 text-white/70" />
                Свежие решения
              </h2>
              <Link
                href="/diary"
                className="muted flex items-center gap-1 text-sm font-medium hover:text-accent dark:hover:text-accent"
              >
                Весь дневник <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" />
              </Link>
            </div>

            <div className="panel overflow-hidden p-0">
              {recent.length === 0 ? (
                <div className="flex flex-col items-center gap-3 px-4 py-8 text-center">
                  <p className="muted text-sm">
                    Пока пусто. Запиши первую решённую задачу — она подтянется по ссылке
                    с Codeforces.
                  </p>
                  <GlassButton asChild size="md" material="tinted" className="bg-accent text-white">
                    <Link href="/diary/new">Добавить задачу</Link>
                  </GlassButton>
                </div>
              ) : (
                <ul className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
                  {recent.map((p) => (
                    <ProblemRowItem key={p.id} problem={p} />
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Последние события */}
          {recentEvents.length > 0 && (
            <section className="mt-5">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-semibold">
                  <HugeiconsIcon icon={TrophyIcon} className="size-5 text-white/70" />
                  Туры и олимпиады
                </h2>
                <Link
                  href="/contests"
                  className="muted flex items-center gap-1 text-sm font-medium hover:text-accent dark:hover:text-accent"
                >
                  Все <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" />
                </Link>
              </div>
              <ul className="panel divide-y divide-black/[0.06] p-0 dark:divide-white/[0.08]">
                {recentEvents.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="chip shrink-0">{EVENT_KIND_LABELS[e.kind]}</span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {e.title}
                    </span>
                    {e.score != null && e.max_score != null && (
                      <span className="muted shrink-0 text-xs tabular-nums">
                        {e.score}/{e.max_score}
                      </span>
                    )}
                    <span className="muted shrink-0 text-xs tabular-nums">
                      {new Date(e.date + "T00:00:00").toLocaleDateString("ru-RU", {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </AppFrame>
  );
}
