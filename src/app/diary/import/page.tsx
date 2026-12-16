"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { RefreshIcon, TrophyIcon } from "@hugeicons/core-free-icons";
import { GlassActionButton, GlassTabs } from "@/components/liquid-glass";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { AppFrame } from "@/components/app-frame";
import { createClient } from "@/lib/supabase/client";
import { useProfile } from "@/lib/use-profile";
import { ratingClass } from "@/lib/cf-colors";
import { ruAuthError } from "@/lib/ru-auth-error";
import type { ImportedProblem } from "@/lib/cf";

type Filter = "new" | "all";

export default function ImportPage() {
  const router = useRouter();
  const supabase = createClient();
  const { profile } = useProfile();

  const [handle, setHandle] = useState("");
  const [items, setItems] = useState<ImportedProblem[]>([]);
  const [existing, setExisting] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<Filter>("new");
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (profile?.cf_handle && !handle) setHandle(profile.cf_handle);
  }, [profile, handle]);

  // Уже решённые задачи — чтобы не импортировать дубли.
  const loadExisting = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from("problems")
      .select("contest_id, problem_index")
      .eq("user_id", user.id)
      .not("contest_id", "is", null);
    const set = new Set<string>();
    for (const p of (data as { contest_id: number; problem_index: string | null }[]) ?? []) {
      if (p.problem_index) set.add(`${p.contest_id}/${p.problem_index}`);
    }
    setExisting(set);
  }, [supabase]);

  useEffect(() => {
    void loadExisting();
  }, [loadExisting]);

  const keyOf = (p: ImportedProblem) => `${p.contestId}/${p.index}`;

  const visible = useMemo(() => {
    const list = filter === "new" ? items.filter((p) => !existing.has(keyOf(p))) : items;
    return list;
  }, [items, existing, filter]);

  async function fetchSubmissions() {
    setError(null);
    const h = handle.trim();
    if (!h) {
      setError("Введи свой хэндл Codeforces");
      return;
    }
    setLoaded(false);
    try {
      const res = await fetch(`/api/cf/status?handle=${encodeURIComponent(h)}&count=500`);
      const data = await res.json();
      if (!res.ok) {
        setError(ruAuthError(data.error ?? "Не удалось получить посылки"));
        return;
      }
      const problems = data.problems as ImportedProblem[];
      setItems(problems);
      // По умолчанию выделяем только новые.
      setSelected(
        new Set(problems.filter((p) => !existing.has(keyOf(p))).map(keyOf))
      );
      setLoaded(true);
      if (problems.length === 0) setError("У этого хэндла нет принятых посылок");
    } catch {
      setError("Сеть недоступна — попробуй позже");
    }
  }

  function toggle(key: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function selectAllVisible() {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const p of visible) next.add(keyOf(p));
      return next;
    });
  }

  function clearSelection() {
    setSelected(new Set());
  }

  async function doImport() {
    setError(null);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      throw new Error("unauthorized");
    }

    const toImport = items.filter(
      (p) => selected.has(keyOf(p)) && !existing.has(keyOf(p))
    );
    if (toImport.length === 0) {
      setError("Ничего не выбрано");
      throw new Error("nothing selected");
    }

    const rows = toImport.map((p) => ({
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

    const { error: insertError } = await supabase.from("problems").insert(rows);
    if (insertError) {
      setError(insertError.message);
      throw new Error(insertError.message);
    }
    router.push("/diary");
  }

  const importCount = items.filter(
    (p) => selected.has(keyOf(p)) && !existing.has(keyOf(p))
  ).length;

  return (
    <AppFrame>
      <div className="mx-auto w-full max-w-xl">
        <h1 className="page-title">Импорт с Codeforces</h1>
        <p className="muted mt-1 text-sm">
          Подтяну все принятые (OK) решения по твоему хэндлу и добавлю в дневник —
          с названием, рейтингом, тегами и датой.
        </p>

        <div className="panel mt-5 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="grow">
              <GlassInput
                size="lg"
                value={handle}
                onValueChange={(v) => {
                  setHandle(v);
                  setError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void fetchSubmissions();
                  }
                }}
                placeholder="tourist"
                aria-label="Хэндл Codeforces"
                start={<HugeiconsIcon icon={TrophyIcon} />}
                clearLabel="Очистить хэндл"
                className="w-full"
              />
            </div>
            <GlassActionButton
              size="lg"
              material="tinted"
              className="bg-accent text-white"
              pendingLabel="Гружу…"
              successLabel="Готово"
              errorLabel="Не вышло — повтори"
              onAction={fetchSubmissions}
            >
              Загрузить
            </GlassActionButton>
          </div>

          {error && (
            <p className="mt-3 text-sm font-medium text-rose-500">{error}</p>
          )}
        </div>

        {loaded && items.length > 0 && (
          <div className="panel mt-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <GlassTabs
                aria-label="Фильтр"
                size="md"
                value={filter}
                onValueChange={(v) => setFilter(v as Filter)}
                options={[
                  { value: "new", label: `Новые (${items.filter((p) => !existing.has(keyOf(p))).length})` },
                  { value: "all", label: `Все (${items.length})` },
                ]}
              />
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={selectAllVisible}
                  className="muted text-xs font-semibold hover:text-accent"
                >
                  Выбрать все
                </button>
                <button
                  type="button"
                  onClick={clearSelection}
                  className="muted text-xs font-semibold hover:text-accent"
                >
                  Снять
                </button>
              </div>
            </div>

            <ul className="mt-3 max-h-[24rem] divide-y divide-white/[0.07] overflow-y-auto">
              {visible.map((p) => {
                const key = keyOf(p);
                const already = existing.has(key);
                const checked = selected.has(key);
                return (
                  <li key={key}>
                    <label
                      className={`flex cursor-pointer items-center gap-3 px-1 py-2.5 ${
                        already ? "opacity-45" : ""
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={already}
                        onChange={() => toggle(key)}
                        className="size-5 shrink-0 accent-[#ff2d6f]"
                      />
                      <span
                        className={`grid h-8 w-12 shrink-0 place-items-center rounded-md text-[12px] font-bold tabular-nums ${
                          p.rating
                            ? ratingClass(p.rating) + " bg-white/[0.06]"
                            : "text-neutral-400 bg-white/[0.06]"
                        }`}
                      >
                        {p.rating ?? "—"}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {p.name}
                        </span>
                        <span className="muted block font-mono text-[11px]">
                          {p.contestId}
                          {p.index}
                          {p.tags.length > 0 && ` · ${p.tags.slice(0, 3).join(", ")}`}
                        </span>
                      </span>
                      <span className="muted shrink-0 text-[11px] tabular-nums">
                        {new Date(p.solvedAt + "T00:00:00").toLocaleDateString("ru-RU", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                      {already && (
                        <span className="chip shrink-0">уже есть</span>
                      )}
                    </label>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 flex items-center gap-3">
              <span className="muted text-sm">
                Выбрано: <b className="text-foreground">{importCount}</b>
              </span>
              <GlassActionButton
                size="lg"
                material="tinted"
                className="ml-auto bg-accent text-white"
                pendingLabel="Импортирую…"
                successLabel="Импортировано"
                errorLabel="Не вышло — повтори"
                onAction={doImport}
              >
                Импортировать {importCount > 0 ? `(${importCount})` : ""}
              </GlassActionButton>
            </div>

            {items.length > 0 && importCount === 0 && filter === "new" && (
              <p className="muted mt-3 text-center text-xs">
                Новых задач нет — все решения по хэндлу уже в дневнике 🎉
              </p>
            )}
          </div>
        )}

        <div className="mt-5 flex items-center justify-between">
          <Link
            href="/diary"
            className="muted text-sm font-medium hover:text-accent"
          >
            ← К дневнику
          </Link>
          <button
            type="button"
            onClick={() => void fetchSubmissions()}
            className="muted flex items-center gap-1.5 text-sm font-medium hover:text-accent"
          >
            <HugeiconsIcon icon={RefreshIcon} className="size-4" />
            Обновить список
          </button>
        </div>
      </div>
    </AppFrame>
  );
}
