"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlarmClockIcon } from "@hugeicons/core-free-icons";
import { ActionBtn, Area, Field, Input, Select, SlideConfirm, inputCls } from "@/components/ui";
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
          <Select
            label="Тип события"
            className="w-full"
            options={KIND_OPTIONS}
            value={kind}
            onChange={(v) => v && setKind(v as EventKind)}
            name="kind"
          />

          <form ref={formRef} onSubmit={(e) => e.preventDefault()} className="contents">
            <Field label="Название" htmlFor="title" hint="Без названия не сохранить">
              <Input
                id="title"
                name="title"
                required
                placeholder="Codeforces Round 918 (Div. 4)"
              />
            </Field>

            <div>
              <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">Дата</p>
              <input
                type="date"
                name="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputCls()}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
                  Баллы
                </p>
                <Input
                  name="score"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  placeholder="12"
                />
              </div>
              <div>
                <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
                  Из скольки
                </p>
                <Input
                  name="max_score"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  placeholder="18"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
                  Длительность, мин
                </p>
                <Input
                  name="duration_min"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  placeholder="150"
                />
              </div>
              <div>
                <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
                  Δ рейтинга
                </p>
                <Input
                  name="rating_delta"
                  type="number"
                  inputMode="numeric"
                  placeholder="+47"
                />
              </div>
            </div>

            <div>
              <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
                Место / команда
              </p>
              <Input
                name="place"
                placeholder="34-е место или «Команда: Алгоритмы»"
              />
            </div>

            <div>
              <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
                Ссылка (необязательно)
              </p>
              <Input
                name="url"
                type="url"
                inputMode="url"
                placeholder="https://codeforces.com/contest/1921"
              />
            </div>

            <div>
              <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
                Заметка (необязательно)
              </p>
              <Area
                name="note"
                rows={3}
                placeholder="Что получилось, что нет, планы…"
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
                  className="size-4 text-accent"
                />
                Старт запустит 5 часов реального времени. Свайп — чтобы случайно не
                нажать.
              </p>
              <SlideConfirm
                pendingLabel="Стартую"
                successLabel="Тур идёт"
                onConfirm={startVirtualTour}
              >
                Свайпни, чтобы начать тур ВсОШ
              </SlideConfirm>
              {started && (
                <p className="text-center text-sm font-medium text-emerald-600 dark:text-emerald-400">
                  Тур запущен! Удачи 🚀
                </p>
              )}
            </div>
          ) : (
            <ActionBtn
              variant="primary"
              size="lg"
              full
              pendingLabel="Сохраняю…"
              successLabel="Сохранено"
              errorLabel="Не вышло — повтори"
              onAction={() => collectAndInsert()}
            >
              Сохранить событие
            </ActionBtn>
          )}

          <Link
            href="/contests"
            className="muted mx-auto text-sm font-medium hover:text-accent dark:hover:text-accent"
          >
            Отмена
          </Link>
        </div>
      </div>
    </AppFrame>
  );
}
