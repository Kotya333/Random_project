"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Delete01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { Btn, Input, RangeSlider, SegTabs, Select, btnClass } from "@/components/ui";
import { AppFrame } from "@/components/app-frame";
import { ProblemRowItem } from "@/components/problem-row";
import { createClient } from "@/lib/supabase/client";
import { useProfile } from "@/lib/use-profile";
import type { ImportedProblem } from "@/lib/cf";
import { ruAuthError } from "@/lib/ru-auth-error";
import type { ProblemRow } from "@/lib/types";
import { VERDICTS } from "@/lib/types";

type Period = "all" | "week" | "month";

export default function DiaryPage() {
  const router = useRouter();
  const supabase = createClient();
  const { profile, loading: profileLoading } = useProfile();
  const [problems, setProblems] = useState<ProblemRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [source, setSource] = useState<"mine" | "cf" | "all">("mine");
  const [period, setPeriod] = useState<Period>("all");
  const [verdict, setVerdict] = useState<string | null>(null);
  const [minRating, setMinRating] = useState(800);
  const [query, setQuery] = useState("");

  const [cfBusy, setCfBusy] = useState(false);
  const [cfNote, setCfNote] = useState<string | null>(null);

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
      .limit(5000);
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

  /** Подгрузить ВСЕ решённые задачи с хэндла, заданного в профиле.
   *  Дубли (по contest/index) пропускаются — добавляются только новые. */
  async function loadAllFromCf() {
    const h = profile?.cf_handle;
    if (!h) return;
    setCfBusy(true);
    setCfNote(null);
    try {
      const res = await fetch(`/api/cf/status?handle=${encodeURIComponent(h)}&count=10000`);
      const data = await res.json();
      if (!res.ok) {
        setCfNote(ruAuthError(String(data.error ?? "Не удалось получить посылки")));
        return;
      }
      const items = data.problems as ImportedProblem[];
      const have = new Set(
        problems
          .filter((p) => p.contest_id && p.problem_index)
          .map((p) => `${p.contest_id}/${p.problem_index}`)
      );
      const fresh = items.filter((p) => !have.has(`${p.contestId}/${p.index}`));
      if (fresh.length === 0) {
        setCfNote("Все решения с Codeforces уже в дневнике.");
        return;
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      const rows = fresh.map((p) => ({
        user_id: user.id,
        source: "codeforces",
        contest_id: p.contestId,
        problem_index: p.index,
        name: p.name,
        rating: p.rating,
        tags: p.tags,
        verdict: "OK",
        url: p.url,
        solved_at: p.solvedAt,
        note: null,
        imported: true,
      }));
      const { data: inserted, error } = await supabase
        .from("problems")
        .insert(rows)
        .select();
      if (error) {
        setCfNote(error.message);
        return;
      }
      setProblems((prev) => [...((inserted as ProblemRow[]) ?? []), ...prev]);
      // Показываем итог целиком: сколько уникальных AC у хэндла вообще
      // (дубли по задаче не считаются — засчитывается первое AC), сколько
      // уже было в дневнике, сколько добавлено сейчас.
      const alreadyHad = items.length - fresh.length;
      setCfNote(
        `Добавлено: ${fresh.length} ✓ · всего уникальных решённых у хэндла: ${items.length}` +
          (alreadyHad > 0 ? ` (уже было в дневнике: ${alreadyHad})` : "")
      );
    } catch {
      setCfNote("Сеть недоступна — попробуй позже");
    } finally {
      setCfBusy(false);
    }
  }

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
      // «Всё» — без нижней границы: since по умолчанию = сегодняшняя
      // полночь, и без этой проверки старые задачи вылетали из списка.
      if (period !== "all" && new Date(p.solved_at + "T00:00:00") < since) return false;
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

  const mineCount = problems.filter((p) => !p.imported).length;
  const cfCount = problems.length - mineCount;

  return (
    <AppFrame>
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Дневник</h1>
          <p className="muted mt-1 text-sm">
            {loading ? "Загрузка…" : `${filtered.length} из ${bySource.length} задач`}
          </p>
        </div>
        <Link
          href="/diary/new"
          className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white shadow-md shadow-accent/30 active:scale-95"
        >
          + Записать
        </Link>
      </div>

      {/* Источник задач */}
      <SegTabs
        ariaLabel="Источник задач"
        value={source}
        onChange={(v) => setSource(v as "mine" | "cf" | "all")}
        options={[
          { value: "mine", label: `Мои (${mineCount})` },
          { value: "cf", label: `CF импорт (${cfCount})` },
          { value: "all", label: "Все" },
        ]}
      />

      {/* Подгрузка с Codeforces — прямо из вкладки */}
      {source === "cf" && (
        <div className="panel mt-3 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Задачи с Codeforces</p>
            <p className="muted mt-0.5 truncate text-xs">
              {profileLoading
                ? "Загружаю профиль…"
                : profile?.cf_handle
                  ? `Хэндл из профиля: ${profile.cf_handle}`
                  : "Хэндл ещё не привязан — привяжи его в профиле"}
            </p>
          </div>
          {!profileLoading &&
            (profile?.cf_handle ? (
              <Btn size="md" disabled={cfBusy} onClick={() => void loadAllFromCf()}>
                {cfBusy ? "Гружу…" : "Подгрузить все задачи"}
              </Btn>
            ) : (
              <Link href="/settings" className={btnClass({ size: "md" })}>
                Привязать хэндл
              </Link>
            ))}
          <Link href="/diary/import" className={btnClass({ variant: "ghost", size: "md" })}>
            Выбрать вручную
          </Link>
        </div>
      )}
      {source === "cf" && cfNote && (
        <p className="mt-3 text-sm font-medium text-white/70">{cfNote}</p>
      )}

      {/* Фильтры */}
      <div className="panel mt-3 flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="grow">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск по названию…"
              aria-label="Поиск по названию"
              start={<HugeiconsIcon icon={Search01Icon} />}
              className="w-full"
            />
          </div>
          <Select
            label="Вердикт"
            className="w-full sm:w-56"
            options={verdictOptions}
            value={verdict ?? "__all"}
            onChange={(v) => setVerdict(v === "__all" ? null : v)}
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full sm:w-auto">
            <p className="muted mb-2 text-xs font-semibold tracking-wide uppercase">
              Период
            </p>
            <SegTabs
              ariaLabel="Период"
              value={period}
              onChange={(v) => setPeriod(v as Period)}
              options={[
                { value: "all", label: "Всё" },
                { value: "week", label: "Неделя" },
                { value: "month", label: "Месяц" },
              ]}
              className="sm:w-64"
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
            />
          </div>
        </div>
      </div>

      {/* Список */}
      <div className="panel mt-3 overflow-hidden p-0">
        {loading ? (
          <p className="muted px-4 py-8 text-center text-sm">Загружаю задачи…</p>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
            <p className="muted text-sm">
              {problems.length === 0
                ? "Дневник пуст. Запиши решённую задачу — или подгрузи все с Codeforces во вкладке «CF импорт»."
                : source === "cf"
                  ? "Импортированных задач нет — нажми «Подгрузить все задачи» выше."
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
