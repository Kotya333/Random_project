"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Delete01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { GlassTabs } from "@/components/liquid-glass";
import { GlassSelect } from "@/components/liquid-glass/glass-select";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { RangeSlider } from "@/components/liquid-glass/controls/RangeSlider";
import { AppFrame } from "@/components/app-frame";
import { ProblemRowItem } from "@/components/problem-row";
import { createClient } from "@/lib/supabase/client";
import type { ProblemRow } from "@/lib/types";
import { VERDICTS } from "@/lib/types";

type Period = "all" | "week" | "month";

export default function DiaryPage() {
  const supabase = createClient();
  const [problems, setProblems] = useState<ProblemRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [source, setSource] = useState<"mine" | "cf" | "all">("mine");
  const [period, setPeriod] = useState<Period>("all");
  const [verdict, setVerdict] = useState<string | null>(null);
  const [minRating, setMinRating] = useState(800);
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("problems")
      .select("*")
      .eq("user_id", user.id)
      .order("solved_at", { ascending: false })
      .limit(1000);
    setProblems((data as ProblemRow[]) ?? []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = useCallback(
    async (id: string) => {
      setProblems((prev) => prev.filter((p) => p.id !== id));
      await supabase.from("problems").delete().eq("id", id);
    },
    [supabase]
  );

  /** Задачи выбранного источника: «Мои» — только ручные (стрик/цель),
   *  «CF импорт» — подтянутые по хэндлу (учитываются в статистике). */
  const bySource = useMemo(() => {
    if (source === "mine") return problems.filter((p) => !p.imported);
    if (source === "cf") return problems.filter((p) => p.imported);
    return problems;
  }, [problems, source]);

  const filtered = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const since = new Date(now);
    if (period === "week") since.setDate(now.getDate() - 6);
    if (period === "month") since.setMonth(now.getMonth() - 1);

    const q = query.trim().toLowerCase();

    return bySource.filter((p) => {
      if (new Date(p.solved_at + "T00:00:00") < since) return false;
      if (verdict && p.verdict !== verdict) return false;
      if (minRating > 800 && (p.rating ?? 0) < minRating) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [bySource, period, verdict, minRating, query]);

  const verdictOptions = useMemo(
    () => [
      { value: "__all", label: "Любой вердикт" },
      ...VERDICTS.map((v) => ({ value: v, label: v })),
    ],
    []
  );

  return (
    <AppFrame>
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Дневник</h1>
          <p className="muted mt-1 text-sm">
            {loading ? "Загрузка…" : `${filtered.length} из ${bySource.length} задач`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/diary/import"
            className="rounded-full border border-white/15 bg-white/[0.08] px-3.5 py-2 text-sm font-semibold text-foreground shadow-sm active:scale-95"
          >
            ⇄ Импорт CF
          </Link>
          <Link
            href="/diary/new"
            className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white shadow-md shadow-accent/30 active:scale-95"
          >
            + Записать
          </Link>
        </div>
      </div>

      {/* Фильтры */}
      <div className="panel mb-4 flex flex-col gap-4 p-4">
        <GlassTabs
          aria-label="Источник задач"
          size="md"
          value={source}
          onValueChange={(v) => setSource(v as "mine" | "cf" | "all")}
          options={[
            { value: "mine", label: `Мои (${problems.filter((p) => !p.imported).length})` },
            { value: "cf", label: `CF импорт (${problems.filter((p) => p.imported).length})` },
            { value: "all", label: "Все" },
          ]}
        />
        <div className="flex flex-wrap items-end gap-3">
          <div className="grow">
            <GlassInput
              size="lg"
              value={query}
              onValueChange={setQuery}
              placeholder="Поиск по названию…"
              aria-label="Поиск по названию"
              start={<HugeiconsIcon icon={Search01Icon} />}
              clearLabel="Очистить поиск"
              className="w-full"
            />
          </div>
          <GlassSelect
            label="Вердикт"
            className="w-full sm:w-56"
            options={verdictOptions}
            value={verdict ?? "__all"}
            onValueChange={(v) => setVerdict(v === "__all" ? null : v)}
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
              Период
            </p>
            <GlassTabs
              aria-label="Период"
              size="md"
              value={period}
              onValueChange={(v) => setPeriod(v as Period)}
              options={[
                { value: "all", label: "Всё" },
                { value: "week", label: "Неделя" },
                { value: "month", label: "Месяц" },
              ]}
            />
          </div>

          <div className="w-full sm:max-w-xs">
            <RangeSlider
              label="Минимальный рейтинг"
              min={800}
              max={3500}
              step={100}
              value={minRating}
              onChange={setMinRating}
              color="#ff2d6f"
            />
          </div>
        </div>
      </div>

      {/* Список */}
      <div className="panel overflow-hidden p-0">
        {loading ? (
          <p className="muted px-4 py-8 text-center text-sm">Загружаю задачи…</p>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
            <p className="muted text-sm">
              {problems.length === 0
                ? "Дневник пуст. Запиши решённую задачу — по ссылке с Codeforces всё подтянется само."
                : source === "cf"
                  ? "Импортированных задач нет — загрузи их с Codeforces по хэндлу."
                  : "Под фильтры ничего не подошло — попробуй ослабить условия."}
            </p>
            {problems.length === 0 && (
              <Link
                href="/diary/new"
                className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-accent/30"
              >
                Первая запись
              </Link>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
            {filtered.map((p) => (
              <li key={p.id} className="relative">
                <ProblemRowItem problem={p} />
                <button
                  type="button"
                  aria-label={`Удалить ${p.name}`}
                  onClick={() => remove(p.id)}
                  className="absolute top-1/2 right-3 grid size-8 -translate-y-1/2 place-items-center rounded-full text-neutral-400 opacity-0 transition-opacity hover:bg-rose-500/10 hover:text-rose-500 focus-visible:opacity-100 group-hover:opacity-100 [li:hover&]:opacity-100"
                >
                  <HugeiconsIcon icon={Delete01Icon} className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppFrame>
  );
}
