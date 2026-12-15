"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  AlarmClockIcon,
  ArrowRight01Icon,
  TrophyIcon,
} from "@hugeicons/core-free-icons";
import {
  GlassButton,
  GlassSlideToConfirm,
} from "@/components/liquid-glass";
import { AppFrame } from "@/components/app-frame";
import { createClient } from "@/lib/supabase/client";
import type { EventRow } from "@/lib/types";
import { EVENT_KIND_LABELS } from "@/lib/types";
import { activeTour, formatTimeLeft } from "@/lib/stats";

function TourBanner({
  tour,
  onFinish,
}: {
  tour: EventRow;
  onFinish: () => Promise<void>;
}) {
  const [left, setLeft] = useState(() => formatTimeLeft(tour.ends_at!));

  useEffect(() => {
    const id = setInterval(() => setLeft(formatTimeLeft(tour.ends_at!)), 1000);
    return () => clearInterval(id);
  }, [tour.ends_at]);

  return (
    <div className="panel mb-5 p-4">
      <div className="flex items-center gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400">
          <HugeiconsIcon icon={AlarmClockIcon} className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{tour.title}</p>
          <p className="muted text-xs">Виртуальный тур ВсОШ · осталось</p>
        </div>
        <span className="text-2xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
          {left}
        </span>
      </div>
      <div className="mt-4">
        <GlassSlideToConfirm
          size="md"
          fillClassName="bg-emerald-600 text-white"
          pendingLabel="Завершаю"
          successLabel="Тур завершён"
          onConfirm={onFinish}
        >
          Свайпни, чтобы завершить тур досрочно
        </GlassSlideToConfirm>
      </div>
    </div>
  );
}

export default function ContestsPage() {
  const supabase = createClient();
  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("events")
      .select("*")
      .eq("user_id", user.id)
      .order("date", { ascending: false })
      .limit(200);
    setEvents((data as EventRow[]) ?? []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  const tour = activeTour(events);

  const finishTour = useCallback(async () => {
    if (!tour) return;
    const now = new Date().toISOString();
    await supabase
      .from("events")
      .update({ is_active: false, ends_at: now })
      .eq("id", tour.id);
    await load();
  }, [supabase, load, tour]);

  const rest = events.filter((e) => e.id !== tour?.id);

  return (
    <AppFrame>
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Туры и олимпиады</h1>
          <p className="muted mt-1 text-sm">
            {loading ? "Загрузка…" : `Событий: ${events.length}`}
          </p>
        </div>
        <Link
          href="/contests/new"
          className="rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-blue-600/30 active:scale-95"
        >
          + Событие
        </Link>
      </div>

      {tour && <TourBanner tour={tour} onFinish={finishTour} />}

      {!loading && rest.length === 0 && !tour && (
        <div className="panel flex flex-col items-center gap-3 px-4 py-10 text-center">
          <p className="muted text-sm">
            Здесь будут туры Codeforces, демки, личные и командные олимпиады.
            Можно запустить 5-часовой виртуальный тур ВсОШ — свайп подтвердит старт.
          </p>
          <GlassButton
            asChild
            size="md"
            material="tinted"
            className="bg-blue-600 text-white"
          >
            <Link href="/contests/new">Создать событие</Link>
          </GlassButton>
        </div>
      )}

      {rest.length > 0 && (
        <ul className="panel divide-y divide-black/[0.06] p-0 dark:divide-white/[0.08]">
          {rest.map((e) => (
            <li key={e.id} className="flex items-center gap-3 px-4 py-3.5">
              <span
                className={[
                  "chip shrink-0",
                  e.kind === "vsh5"
                    ? "bg-blue-500/15 text-blue-600 dark:text-blue-400"
                    : "",
                ].join(" ")}
              >
                {EVENT_KIND_LABELS[e.kind]}
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{e.title}</p>
                <p className="muted truncate text-xs">
                  {e.place && `${e.place} · `}
                  {e.duration_min && `${e.duration_min} мин · `}
                  {e.note || "\u00A0"}
                </p>
              </div>

              {e.score != null && e.max_score != null && (
                <span className="shrink-0 rounded-lg bg-black/[0.04] px-2 py-1 text-xs font-bold tabular-nums dark:bg-white/[0.08]">
                  {e.score}/{e.max_score}
                </span>
              )}
              {e.rating_delta != null && e.rating_delta !== 0 && (
                <span
                  className={[
                    "shrink-0 text-xs font-bold tabular-nums",
                    e.rating_delta > 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400",
                  ].join(" ")}
                >
                  {e.rating_delta > 0 ? "+" : ""}
                  {e.rating_delta}
                </span>
              )}
              <span className="muted shrink-0 text-xs tabular-nums">
                {new Date(e.date + "T00:00:00").toLocaleDateString("ru-RU", {
                  day: "numeric",
                  month: "short",
                  year: "2-digit",
                })}
              </span>
              {e.url && (
                <a
                  href={e.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Открыть страницу события"
                  className="muted shrink-0 hover:text-blue-600"
                >
                  <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" />
                </a>
              )}
            </li>
          ))}
        </ul>
      )}

      {!loading && rest.length > 0 && (
        <p className="muted mt-4 flex items-center justify-center gap-2 text-xs">
          <HugeiconsIcon icon={TrophyIcon} className="size-4" />
          Всего событий: {events.length}
        </p>
      )}
    </AppFrame>
  );
}
