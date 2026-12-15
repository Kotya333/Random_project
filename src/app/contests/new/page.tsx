"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlarmClockIcon } from "@hugeicons/core-free-icons";
import {
  GlassActionButton,
  GlassSlideToConfirm,
} from "@/components/liquid-glass";
import { GlassInput, GlassInputError } from "@/components/liquid-glass/glass-input";
import { GlassSelect } from "@/components/liquid-glass/glass-select";
import { AppFrame } from "@/components/app-frame";
import { createClient } from "@/lib/supabase/client";
import type { EventKind } from "@/lib/types";

const KIND_OPTIONS = [
  { value: "tour", label: "Тур Codeforces" },
  { value: "demke", label: "Демка" },
  { value: "olympiad", label: "Олимпиада (ВсОШ и т.п.)" },
  { value: "team", label: "Командная олимпиада" },
  { value: "vsh5", label: "Виртуальный тур ВсОШ · 5 часов" },
];

export default function NewEventPage() {
  const router = useRouter();
  const supabase = createClient();
  const formRef = useRef<HTMLFormElement>(null);

  const [kind, setKind] = useState<EventKind>("tour");
  const [started, setStarted] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  // Дата ставится после монтирования — иначе SSR/клиент могут разойтись.
  const [date, setDate] = useState("");

  useEffect(() => {
    setDate(new Date().toISOString().slice(0, 10));
  }, []);

  const isVsh5 = kind === "vsh5";

  const defaultDate = date || new Date().toISOString().slice(0, 10);

  async function collectAndInsert(extra: Record<string, unknown> = {}) {
    setSaveError(null);
    const fd = new FormData(formRef.current!);
    const title = String(fd.get("title") ?? "").trim();
    if (!title) {
      setSaveError("Нужно название события");
      throw new Error("no title");
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      throw new Error("unauthorized");
    }

    const score = String(fd.get("score") ?? "").trim();
    const maxScore = String(fd.get("max_score") ?? "").trim();
    const duration = String(fd.get("duration_min") ?? "").trim();
    const delta = String(fd.get("rating_delta") ?? "").trim();

    const { error } = await supabase.from("events").insert({
      user_id: user.id,
      kind,
      title,
      date: String(fd.get("date") || "") || defaultDate,
      duration_min: duration ? Number(duration) : null,
      place: String(fd.get("place") ?? "").trim() || null,
      score: score ? Number(score) : null,
      max_score: maxScore ? Number(maxScore) : null,
      rating_delta: delta ? Number(delta) : null,
      url: String(fd.get("url") ?? "").trim() || null,
      note: String(fd.get("note") ?? "").trim() || null,
      ...extra,
    });
    if (error) {
      setSaveError(error.message);
      throw new Error(error.message);
    }
    router.push("/contests");
  }

  /** Старт 5-часового виртуального тура ВсОШ — только свайпом. */
  async function startVirtualTour() {
    const now = Date.now();
    await collectAndInsert({
      is_active: true,
      started_at: new Date(now).toISOString(),
      ends_at: new Date(now + 5 * 3600_000).toISOString(),
      duration_min: 300,
      date: new Date(now).toISOString().slice(0, 10),
    });
    setStarted(true);
  }

  return (
    <AppFrame>
      <div className="mx-auto w-full max-w-xl">
        <h1 className="page-title">Новое событие</h1>
        <p className="muted mt-1 text-sm">
          Тур, демка, олимпиада — или 5-часовой виртуальный тур ВсОШ.
        </p>

        <div className="panel mt-5 flex flex-col gap-4 p-4">
          <GlassSelect
            label="Тип события"
            className="w-full"
            options={KIND_OPTIONS}
            value={kind}
            onValueChange={(v) => v && setKind(v as EventKind)}
            name="kind"
          />

          <form ref={formRef} onSubmit={(e) => e.preventDefault()} className="contents">
            <Field name="title">
              <FieldLabel>Название</FieldLabel>
              <GlassInput
                size="lg"
                name="title"
                required
                placeholder="Codeforces Round 918 (Div. 4)"
                clearLabel="Очистить название"
                className="w-full"
              />
              <GlassInputError match="valueMissing">Без названия не сохранить</GlassInputError>
            </Field>

            <div>
              <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">Дата</p>
              <input
                type="date"
                name="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-12 w-full rounded-xl border border-black/10 bg-white/70 px-3 text-[15px] text-neutral-900 outline-none backdrop-blur-md dark:border-white/15 dark:bg-white/10 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
                  Баллы
                </p>
                <GlassInput
                  size="lg"
                  name="score"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  placeholder="12"
                  className="w-full"
                />
              </div>
              <div>
                <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
                  Из скольки
                </p>
                <GlassInput
                  size="lg"
                  name="max_score"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  placeholder="18"
                  className="w-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
                  Длительность, мин
                </p>
                <GlassInput
                  size="lg"
                  name="duration_min"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  placeholder="150"
                  className="w-full"
                />
              </div>
              <div>
                <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
                  Δ рейтинга
                </p>
                <GlassInput
                  size="lg"
                  name="rating_delta"
                  type="number"
                  inputMode="numeric"
                  placeholder="+47"
                  className="w-full"
                />
              </div>
            </div>

            <div>
              <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
                Место / команда
              </p>
              <GlassInput
                size="lg"
                name="place"
                placeholder="34-е место или «Команда: Алгоритмы»"
                clearLabel="Очистить"
                className="w-full"
              />
            </div>

            <div>
              <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
                Ссылка (необязательно)
              </p>
              <GlassInput
                size="lg"
                name="url"
                type="url"
                inputMode="url"
                placeholder="https://codeforces.com/contest/1921"
                clearLabel="Очистить ссылку"
                className="w-full"
              />
            </div>

            <div>
              <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
                Заметка (необязательно)
              </p>
              <textarea
                name="note"
                rows={3}
                placeholder="Что получилось, что нет, планы…"
                className="w-full resize-none rounded-xl border border-black/10 bg-white/70 px-3 py-2.5 text-[15px] text-neutral-900 outline-none backdrop-blur-md placeholder:text-neutral-400 dark:border-white/15 dark:bg-white/10 dark:text-white"
              />
            </div>
          </form>

          {saveError && (
            <p className="text-sm font-medium text-rose-600 dark:text-rose-400">
              {saveError}
            </p>
          )}

          {isVsh5 ? (
            <div className="flex flex-col gap-3">
              <p className="muted flex items-center gap-2 text-sm">
                <HugeiconsIcon
                  icon={AlarmClockIcon}
                  className="size-4 text-blue-500"
                />
                Старт запустит 5 часов реального времени. Свайп — чтобы случайно не
                нажать.
              </p>
              <GlassSlideToConfirm
                size="lg"
                fillClassName="bg-blue-600 text-white"
                pendingLabel="Стартую"
                successLabel="Тур идёт"
                onConfirm={startVirtualTour}
              >
                Свайпни, чтобы начать тур ВсОШ
              </GlassSlideToConfirm>
              {started && (
                <p className="text-center text-sm font-medium text-emerald-600 dark:text-emerald-400">
                  Тур запущен! Удачи 🚀
                </p>
              )}
            </div>
          ) : (
            <GlassActionButton
              size="lg"
              material="tinted"
              className="w-full bg-blue-600 text-white"
              pendingLabel="Сохраняю…"
              successLabel="Сохранено"
              errorLabel="Не вышло — повтори"
              onAction={() => collectAndInsert()}
            >
              Сохранить событие
            </GlassActionButton>
          )}

          <Link
            href="/contests"
            className="muted mx-auto text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400"
          >
            Отмена
          </Link>
        </div>
      </div>
    </AppFrame>
  );
}
