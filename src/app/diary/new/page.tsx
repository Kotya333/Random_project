"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { HugeiconsIcon } from "@hugeicons/react";
import { CodeIcon } from "@hugeicons/core-free-icons";
import { GlassActionButton, GlassButton } from "@/components/liquid-glass";
import { GlassInput, GlassInputError } from "@/components/liquid-glass/glass-input";
import { GlassSelect } from "@/components/liquid-glass/glass-select";
import { AppFrame } from "@/components/app-frame";
import { createClient } from "@/lib/supabase/client";
import { cfProblemUrl, parseCfRef, type CfProblemInfo } from "@/lib/cf";
import { ratingClass } from "@/lib/cf-colors";
import { VERDICTS } from "@/lib/types";

type FetchState = "idle" | "loading" | "found" | "notfound" | "manual";

export default function NewProblemPage() {
  const router = useRouter();
  const supabase = createClient();

  const [url, setUrl] = useState("");
  const [fetchState, setFetchState] = useState<FetchState>("idle");
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [rating, setRating] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [contestId, setContestId] = useState<number | "">("");
  const [problemIndex, setProblemIndex] = useState("");
  const [normUrl, setNormUrl] = useState<string | null>(null);

  const [verdict, setVerdict] = useState<string>("OK");
  // Дата ставится после монтирования — иначе SSR/клиент могут разойтись.
  const [solvedAt, setSolvedAt] = useState("");

  useEffect(() => {
    setSolvedAt(new Date().toISOString().slice(0, 10));
  }, []);
  const [note, setNote] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);

  const verdictOptions = useMemo(
    () => VERDICTS.map((v) => ({ value: v, label: v })),
    []
  );

  /** Тянет данные задачи с Codeforces по ссылке или короткой записи 1921F. */
  async function fetchProblem() {
    setFetchError(null);
    if (!url.trim()) return;
    setFetchState("loading");
    try {
      const res = await fetch(`/api/cf/problem?url=${encodeURIComponent(url)}`);
      const data = await res.json();
      if (!res.ok) {
        // Не ссылка — пробуем короткую запись вручную (сервер тоже парсит).
        setFetchState("manual");
        setFetchError(data.error ?? "Не удалось подтянуть задачу");
        return;
      }
      const info = data as CfProblemInfo;
      setFetchState("found");
      setName(info.name);
      setRating(info.rating != null ? String(info.rating) : "");
      setTagsText(info.tags.join(", "));
      setContestId(info.contestId);
      setProblemIndex(info.index);
      setNormUrl(info.url);
    } catch {
      setFetchState("manual");
      setFetchError("Сеть недоступна — заполни данные вручную");
    }
  }

  /** Если в поле уже лежит готовая ссылка — подтягиваем сразу при расфокусе. */
  function onBlurFetch() {
    if (fetchState === "idle" || fetchState === "manual") {
      if (parseCfRef(url)) void fetchProblem();
    }
  }

  async function save() {
    setSaveError(null);
    if (!name.trim()) {
      setSaveError("Укажи название задачи");
      throw new Error("no name");
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      throw new Error("unauthorized");
    }

    const ref = parseCfRef(url);
    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const { error } = await supabase.from("problems").insert({
      user_id: user.id,
      source: ref && fetchState === "found" ? "codeforces" : "manual",
      contest_id: contestId === "" ? null : Number(contestId),
      problem_index: problemIndex || null,
      name: name.trim(),
      rating: rating === "" ? null : Number(rating),
      tags,
      verdict,
      url: normUrl ?? (ref ? cfProblemUrl(ref) : null),
      solved_at: solvedAt,
      note: note.trim() || null,
    });
    if (error) {
      setSaveError(error.message);
      throw new Error(error.message);
    }
    router.push("/diary");
  }

  return (
    <AppFrame>
      <div className="mx-auto w-full max-w-xl">
        <h1 className="page-title">Новая запись</h1>
        <p className="muted mt-1 text-sm">
          Вставь ссылку на задачу Codeforces — название, рейтинг и теги подтянутся сами.
        </p>

        {/* Шаг 1: ссылка */}
        <div className="panel mt-5 p-4">
          <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
            Задача Codeforces
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="grow">
              <GlassInput
                size="lg"
                value={url}
                onValueChange={(v) => {
                  setUrl(v);
                  if (fetchState !== "idle") setFetchState("idle");
                }}
                onBlur={onBlurFetch}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void fetchProblem();
                  }
                }}
                placeholder="codeforces.com/problemset/problem/1921/F"
                aria-label="Ссылка на задачу Codeforces"
                start={<HugeiconsIcon icon={CodeIcon} />}
                clearLabel="Очистить ссылку"
                className="w-full"
              />
            </div>
            <GlassButton
              size="lg"
              material="tinted"
              className="bg-blue-600 text-white sm:w-auto"
              disabled={fetchState === "loading"}
              onClick={() => void fetchProblem()}
            >
              {fetchState === "loading" ? "Ищу…" : "Подтянуть"}
            </GlassButton>
          </div>

          {fetchError && fetchState === "manual" && (
            <p className="mt-3 text-sm text-amber-600 dark:text-amber-400">
              {fetchError}. Заполни название и рейтинг вручную ниже.
            </p>
          )}
          {fetchState === "notfound" && (
            <p className="mt-3 text-sm text-amber-600 dark:text-amber-400">
              Задача не найдена в problemset — заполни вручную.
            </p>
          )}
          {fetchState === "found" && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                ✓ Подтянуто из Codeforces
              </span>
              {rating !== "" && (
                <span className={`text-sm font-bold ${ratingClass(Number(rating))}`}>
                  {rating}
                </span>
              )}
              {tagsText &&
                tagsText
                  .split(",")
                  .slice(0, 5)
                  .map((t) => (
                    <span key={t.trim()} className="chip">
                      {t.trim()}
                    </span>
                  ))}
            </div>
          )}
        </div>

        {/* Шаг 2: поля */}
        <div className="panel mt-3 flex flex-col gap-4 p-4">
          <Field name="name">
            <FieldLabel>Название</FieldLabel>
            <GlassInput
              size="lg"
              name="name"
              required
              value={name}
              onValueChange={setName}
              placeholder="F. Shipping Spheres"
              clearLabel="Очистить название"
              className="w-full"
            />
            <GlassInputError match="valueMissing">Без названия не сохранить</GlassInputError>
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field name="rating">
              <FieldLabel>Рейтинг (800–3500)</FieldLabel>
              <GlassInput
                size="lg"
                name="rating"
                type="number"
                inputMode="numeric"
                min={800}
                max={3500}
                step={100}
                value={rating}
                onValueChange={setRating}
                placeholder="1900"
                className="w-full"
              />
            </Field>

            <div>
              <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
                Дата решения
              </p>
              <input
                type="date"
                name="solved_at"
                value={solvedAt}
                onChange={(e) => setSolvedAt(e.target.value)}
                className="h-12 w-full rounded-xl border border-black/10 bg-white/70 px-3 text-[15px] text-neutral-900 outline-none backdrop-blur-md dark:border-white/15 dark:bg-white/10 dark:text-white"
              />
            </div>
          </div>

          <div>
            <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
              Теги (через запятую)
            </p>
            <GlassInput
              size="lg"
              name="tags"
              value={tagsText}
              onValueChange={setTagsText}
              placeholder="dp, graphs, trees"
              clearLabel="Очистить теги"
              className="w-full"
            />
          </div>

          <GlassSelect
            label="Вердикт"
            className="w-full"
            options={verdictOptions}
            value={verdict}
            onValueChange={(v) => v && setVerdict(v)}
            name="verdict"
          />

          <div>
            <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
              Заметка (необязательно)
            </p>
            <textarea
              name="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder="Идея решения, где застрял, что запомнить…"
              className="w-full resize-none rounded-xl border border-black/10 bg-white/70 px-3 py-2.5 text-[15px] text-neutral-900 outline-none backdrop-blur-md placeholder:text-neutral-400 dark:border-white/15 dark:bg-white/10 dark:text-white"
            />
          </div>

          {saveError && (
            <p className="text-sm font-medium text-rose-600 dark:text-rose-400">
              {saveError}
            </p>
          )}

          <GlassActionButton
            size="lg"
            material="tinted"
            className="w-full bg-blue-600 text-white"
            pendingLabel="Сохраняю…"
            successLabel="Сохранено"
            errorLabel="Не вышло — повтори"
            onAction={save}
          >
            Сохранить в дневник
          </GlassActionButton>
        </div>
      </div>
    </AppFrame>
  );
}
