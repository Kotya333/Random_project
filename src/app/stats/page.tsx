"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ChartLineData01Icon,
  FlameIcon,
  Target01Icon,
} from "@hugeicons/core-free-icons";
import { GlassCard } from "@/components/liquid-glass";
import { AppFrame } from "@/components/app-frame";
import { createClient } from "@/lib/supabase/client";
import { useProfile } from "@/lib/use-profile";
import type { EventRow, ProblemRow } from "@/lib/types";
import { ratingHex, verdictClass } from "@/lib/cf-colors";
import type { CfRatingPoint, CfUserInfo } from "@/lib/cf";
import {
  averageRating,
  calcStreak,
  maxRatingOf,
  ratingDistribution,
  tagTop,
  verdictSplit,
  weeklyActivity,
} from "@/lib/stats";

const TOOLTIP = {
  contentStyle: {
    background: "rgba(12, 8, 11, 0.95)",
    border: "1px solid rgba(255, 45, 111, 0.4)",
    borderRadius: 12,
    color: "#fff",
    fontSize: 12,
    padding: "6px 10px",
    boxShadow: "0 8px 24px rgba(255, 45, 111, 0.15)",
  },
  labelStyle: { color: "rgba(255, 133, 179, 0.9)" },
  cursor: { fill: "rgba(255, 45, 111, 0.08)" },
};

const AXIS_TICK = { fill: "rgba(255, 175, 205, 0.75)", fontSize: 10 };
const GRID = "rgba(255, 255, 255, 0.1)";

function SectionTitle({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <h2 className="mb-2.5 flex items-center gap-2 text-base font-semibold">
      {icon}
      {children}
    </h2>
  );
}

export default function StatsPage() {
  const supabase = createClient();
  const { profile } = useProfile();
  const [problems, setProblems] = useState<ProblemRow[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [cfInfo, setCfInfo] = useState<CfUserInfo | null>(null);
  const [cfHistory, setCfHistory] = useState<CfRatingPoint[]>([]);
  const [cfStatus, setCfStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }
    const [p, e] = await Promise.all([
      supabase
        .from("problems")
        .select("*")
        .eq("user_id", user.id)
        .order("solved_at", { ascending: false })
        .limit(3000),
      supabase
        .from("events")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false })
        .limit(500),
    ]);
    setProblems((p.data as ProblemRow[]) ?? []);
    setEvents((e.data as EventRow[]) ?? []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  // Рейтинговая история Codeforces по привязанному хэндлу.
  useEffect(() => {
    const handle = profile?.cf_handle;
    if (!handle) {
      setCfInfo(null);
      setCfHistory([]);
      setCfStatus("idle");
      return;
    }
    setCfStatus("loading");
    Promise.all([
      fetch(`/api/cf/user?handle=${encodeURIComponent(handle)}`).then((r) => r.json()),
      fetch(`/api/cf/rating?handle=${encodeURIComponent(handle)}`).then((r) => r.json()),
    ])
      .then(([info, hist]) => {
        if (info && !info.error) {
          setCfInfo(info as CfUserInfo);
          setCfStatus("ok");
        } else {
          setCfStatus("error");
        }
        if (hist && Array.isArray(hist.history)) {
          setCfHistory(hist.history as CfRatingPoint[]);
        }
      })
      .catch(() => setCfStatus("error"));
  }, [profile?.cf_handle]);

  const streak = calcStreak(problems.map((p) => p.solved_at));
  const avg = averageRating(problems);
  const max = maxRatingOf(problems);
  const dist = ratingDistribution(problems);
  const weekly = weeklyActivity(problems, 12);
  const tags = tagTop(problems, 8);
  const verdicts = verdictSplit(problems);

  const maxTag = tags[0]?.count ?? 1;

  return (
    <AppFrame>
      <h1 className="page-title">Статистика</h1>
      <p className="muted mt-1 mb-5 text-sm">
        {loading
          ? "Загрузка…"
          : `Решено задач: ${problems.length} · Событий: ${events.length} · Стрик: ${streak}`}
      </p>

      {/* Сводка */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <GlassCard className="p-4">
          <p className="muted flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide">
            <HugeiconsIcon icon={Target01Icon} className="size-3.5 text-accent" />
            Всего
          </p>
          <p className="mt-1.5 text-3xl font-bold tabular-nums">{problems.length}</p>
        </GlassCard>
        <GlassCard className="p-4">
          <p className="muted text-xs font-semibold uppercase tracking-wide">Средний</p>
          <p className="mt-1.5 text-3xl font-bold tabular-nums text-accent">
            {avg ?? "—"}
          </p>
        </GlassCard>
        <GlassCard className="p-4">
          <p className="muted text-xs font-semibold uppercase tracking-wide">Максимум</p>
          <p className="mt-1.5 text-3xl font-bold tabular-nums text-rose-500">
            {max ?? "—"}
          </p>
        </GlassCard>
        <GlassCard className="p-4">
          <p className="muted flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide">
            <HugeiconsIcon icon={FlameIcon} className="size-3.5 text-orange-500" />
            Стрик
          </p>
          <p className="mt-1.5 text-3xl font-bold tabular-nums">{streak}</p>
        </GlassCard>
      </div>

      {/* Распределение по рейтингам */}
      <section className="panel mt-4 p-4">
        <SectionTitle icon={<HugeiconsIcon icon={ChartLineData01Icon} className="size-5 text-accent" />}>
          Распределение по рейтингам
        </SectionTitle>
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dist} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
              <XAxis dataKey="label" tick={AXIS_TICK} interval={1} axisLine={false} tickLine={false} />
              <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip {...TOOLTIP} />
              <Bar dataKey="count" name="Задач" radius={[5, 5, 0, 0]}>
                {dist.map((d) => (
                  <Cell
                    key={d.label}
                    fill={d.label === "—" ? "#6b7280" : ratingHex(Number(d.label))}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Активность по неделям */}
      <section className="panel mt-4 p-4">
        <SectionTitle icon={<HugeiconsIcon icon={FlameIcon} className="size-5 text-orange-500" />}>
          Активность: решения по неделям
        </SectionTitle>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekly} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="rasp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ff85b3" />
                  <stop offset="100%" stopColor="#e11d64" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
              <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} interval={1} />
              <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip {...TOOLTIP} />
              <Bar dataKey="count" name="Задач" fill="url(#rasp)" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Рейтинг Codeforces */}
      <section className="panel mt-4 p-4">
        <SectionTitle icon={<HugeiconsIcon icon={ChartLineData01Icon} className="size-5 text-accent" />}>
          Рейтинг Codeforces
        </SectionTitle>
        {!profile?.cf_handle ? (
          <p className="muted py-6 text-center text-sm">
            Хэндл не привязан. Сделай это в{" "}
            <a href="/settings" className="font-semibold text-accent">
              настройках
            </a>{" "}
            — и здесь появится график рейтинга.
          </p>
        ) : cfStatus === "loading" ? (
          <p className="muted py-6 text-center text-sm">Загружаю историю с Codeforces…</p>
        ) : cfStatus === "error" ? (
          <p className="muted py-6 text-center text-sm">
            Не удалось получить данные Codeforces. Проверь хэндл в настройках.
          </p>
        ) : cfHistory.length === 0 ? (
          <p className="muted py-6 text-center text-sm">
            У {profile.cf_handle} пока нет рейтинговых контестов.
            {cfInfo && ` Текущий: ${cfInfo.rating ?? "без рейтинга"}`}
          </p>
        ) : (
          <>
            {cfInfo && (
              <div className="mb-3 flex flex-wrap gap-2">
                <span className="chip font-semibold">{cfInfo.handle}</span>
                {cfInfo.rank && <span className="chip">{cfInfo.rank}</span>}
                <span className="chip">
                  рейтинг {cfInfo.rating ?? "—"} · пик {cfInfo.maxRating ?? "—"}
                </span>
              </div>
            )}
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cfHistory} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
                  <defs>
                    <linearGradient id="raspArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ff2d6f" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#ff2d6f" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
                  <XAxis
                    dataKey="time"
                    type="number"
                    domain={["dataMin", "dataMax"]}
                    tickFormatter={(t: number) =>
                      new Date(t).toLocaleDateString("ru-RU", {
                        day: "2-digit",
                        month: "2-digit",
                      })
                    }
                    tick={AXIS_TICK}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} domain={["auto", "auto"]} />
                  <Tooltip
                    {...TOOLTIP}
                    labelFormatter={(t) =>
                      new Date(Number(t)).toLocaleDateString("ru-RU")
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="newRating"
                    name="Рейтинг"
                    stroke="#ff2d6f"
                    strokeWidth={2.5}
                    fill="url(#raspArea)"
                    dot={false}
                    activeDot={{ r: 4, fill: "#ff2d6f", stroke: "#fff", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </section>

      {/* Теги и вердикты */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="panel p-4">
          <SectionTitle icon={<span className="text-base">🏷️</span>}>
            Топ тем
          </SectionTitle>
          {tags.length === 0 ? (
            <p className="muted py-4 text-center text-sm">Пока нет задач с тегами.</p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {tags.map((t) => (
                <li key={t.tag} className="flex items-center gap-3">
                  <span className="w-28 shrink-0 truncate text-sm font-medium">{t.tag}</span>
                  <span className="h-5 grow overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
                    <span
                      className="block h-full rounded-full bg-gradient-to-r from-accent to-accent-soft"
                      style={{ width: `${Math.max(8, (t.count / maxTag) * 100)}%` }}
                    />
                  </span>
                  <span className="muted w-8 shrink-0 text-right text-sm font-semibold tabular-nums">
                    {t.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel p-4">
          <SectionTitle icon={<span className="text-base">✅</span>}>Вердикты</SectionTitle>
          {verdicts.length === 0 ? (
            <p className="muted py-4 text-center text-sm">Записей пока нет.</p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {verdicts.map((v) => {
                const pct = problems.length
                  ? Math.round((v.count / problems.length) * 100)
                  : 0;
                return (
                  <li key={v.verdict} className="flex items-center gap-3">
                    <span
                      className={`w-24 shrink-0 rounded-full px-2.5 py-1 text-center text-xs font-bold ${verdictClass(v.verdict)}`}
                    >
                      {v.verdict}
                    </span>
                    <span className="h-5 grow overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
                      <span
                        className="block h-full rounded-full bg-accent"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </span>
                    <span className="muted w-14 shrink-0 text-right text-sm font-semibold tabular-nums">
                      {v.count} · {pct}%
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </AppFrame>
  );
}
