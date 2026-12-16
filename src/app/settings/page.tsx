"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Logout01Icon,
  Share01Icon,
  Target01Icon,
  TrophyIcon,
  User02Icon,
} from "@hugeicons/core-free-icons";
import { ActionBtn, Btn, Input } from "@/components/ui";
import { AppFrame } from "@/components/app-frame";
import { createClient } from "@/lib/supabase/client";
import { useProfile } from "@/lib/use-profile";
import { normalizeCfHandle, type CfUserInfo } from "@/lib/cf";

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3.5">
      <span className="shrink-0 text-sm text-white/55">{label}</span>
      <span className="min-w-0 truncate text-right text-sm font-medium">{children}</span>
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const supabase = createClient();
  const { profile, setProfile, loading, error: profileError, reload } = useProfile();

  const [email, setEmail] = useState<string | null>(null);
  const [handle, setHandle] = useState("");
  const [cfInfo, setCfInfo] = useState<CfUserInfo | null>(null);
  const [cfError, setCfError] = useState<string | null>(null);
  const [cfWarn, setCfWarn] = useState<string | null>(null);
  const [goal, setGoal] = useState<string>("300");
  const [savedGoal, setSavedGoal] = useState(false);
  const [goalError, setGoalError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (profile) {
      setHandle(profile.cf_handle ?? "");
      setGoal(String(profile.goal ?? 300));
    }
  }, [profile]);

  // Почта аккаунта — из Supabase Auth (не из profiles).
  useEffect(() => {
    let alive = true;
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (alive) setEmail(data.user?.email ?? null);
    })();
    return () => {
      alive = false;
    };
  }, [supabase]);

  useEffect(() => {
    if (!profile?.cf_handle) {
      setCfInfo(null);
      return;
    }
    fetch(`/api/cf/user?handle=${encodeURIComponent(profile.cf_handle)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d && !d.error) setCfInfo(d as CfUserInfo);
      })
      .catch(() => {});
  }, [profile?.cf_handle]);

  /** Описание ответа для диагностики: «текст ошибки (HTTP xxx)». */
  async function describeRes(res: Response): Promise<string> {
    try {
      const d = (await res.json()) as { error?: string };
      if (d && d.error) return `${d.error} (HTTP ${res.status})`;
    } catch {
      /* не JSON */
    }
    return `HTTP ${res.status}`;
  }

  function describeEx(e: unknown): string {
    return e instanceof Error ? e.message : String(e);
  }

  /** Сохранение хэндла в профиль: ловим И error-объект, И сетевой reject. */
  async function doUpdate(cfHandle: string | null) {
    if (!profile) throw new Error("Профиль ещё не загрузился — обнови страницу и повтори");
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ cf_handle: cfHandle })
        .eq("id", profile.id);
      if (error) throw new Error(error.message);
    } catch (e) {
      throw new Error(`Не сохранилось в профиль Supabase: ${describeEx(e)}`);
    }
    setProfile({ ...profile, cf_handle: cfHandle });
  }

  /** Привязка хэндла.
   *  Воронка: каждая ошибка уходит наверх ОДНИМ сообщением (cfError),
   *  поэтому «Ошибка — смотри ниже» никогда не бывает без текста ниже.
   *  Проба 1 — /api/cf/status (тот же запрос, что в импорте дневника),
   *  проба 2 — /api/cf/user. Если обе упали из-за сервера/сети/лимитов CF —
   *  всё равно привязываем, но с предупреждением (ник не найден = блокируем). */
  async function linkCf() {
    setCfError(null);
    setCfWarn(null);
    try {
      const warn = await linkInner();
      if (warn) setCfWarn(warn);
    } catch (e) {
      const msg = describeEx(e) || "Неизвестная ошибка привязки — попробуй ещё раз";
      setCfError(msg);
      console.error("linkCf:", e);
      throw e;
    }
  }

  async function linkInner(): Promise<string | undefined> {
    if (!profile) {
      throw new Error("Профиль ещё не загрузился — обнови страницу и повтори");
    }
    const h = normalizeCfHandle(handle);
    if (!h) {
      throw new Error("Похоже, это не хэндл Codeforces: нужен ник или ссылка на профиль");
    }

    const fails: string[] = [];
    let ok = false;
    let info: CfUserInfo | null = null;

    // Проба 1 — валидация тем же запросом, что и импорт в дневнике.
    try {
      const res = await fetch(`/api/cf/status?handle=${encodeURIComponent(h)}&count=500`);
      if (res.ok) ok = true;
      else fails.push(await describeRes(res));
    } catch (e) {
      fails.push(describeEx(e));
    }

    // Проба 2 — user.info: и запасной путь, и источник ранга/рейтинга.
    try {
      const res = await fetch(`/api/cf/user?handle=${encodeURIComponent(h)}`);
      if (res.ok) {
        const parsed = (await res.json()) as Partial<CfUserInfo>;
        info = {
          handle: parsed.handle ?? h,
          rating: parsed.rating ?? null,
          maxRating: parsed.maxRating ?? null,
          rank: parsed.rank ?? null,
          maxRank: parsed.maxRank ?? null,
          contribution: parsed.contribution ?? 0,
        };
        ok = true;
      } else {
        fails.push(await describeRes(res));
      }
    } catch (e) {
      fails.push(describeEx(e));
    }

    if (!ok) {
      const detail = fails.join(" · ");
      // CF чётко сказал «нет такого юзера» — настоящая ошибка ввода.
      if (/not found|does not exist|no such|не найден/i.test(detail)) {
        throw new Error(`Ник Codeforces «${h}» не найден — проверь написание`);
      }
      // Сервер/сеть/лимиты — не виноват юзер: привязываем с предупреждением.
      const finalHandle = h;
      await doUpdate(finalHandle);
      setCfInfo(null);
      return `Codeforces сейчас недоступен (${detail}). Хэндл сохранён без проверки — импорт покажет, если ник не тот.`;
    }

    const finalHandle = info?.handle ?? h;
    await doUpdate(finalHandle);
    if (info) setCfInfo(info);
    return undefined;
  }

  async function unlinkCf() {
    setCfError(null);
    setCfWarn(null);
    try {
      await doUpdate(null);
    } catch (e) {
      setCfError(describeEx(e));
      throw e;
    }
    setCfInfo(null);
    setHandle("");
  }

  async function saveGoal() {
    setGoalError(null);
    try {
      if (!profile) throw new Error("Профиль ещё не загрузился — обнови страницу");
      const g = Number(goal);
      if (!g || g < 10) throw new Error("Цель — число от 10");
      const { error } = await supabase
        .from("profiles")
        .update({ goal: g })
        .eq("id", profile.id);
      if (error) throw new Error(`Не сохранилось: ${error.message}`);
      setProfile({ ...profile, goal: g });
      setSavedGoal(true);
      setTimeout(() => setSavedGoal(false), 2000);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setGoalError(msg);
      throw e;
    }
  }

  async function signOut() {
    setSigningOut(true);
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <AppFrame>
      <div className="mx-auto w-full max-w-xl">
        <h1 className="page-title">Профиль</h1>

        {/* Информация о пользователе */}
        <section className="panel mt-5 overflow-hidden p-0">
          <div className="flex items-center gap-4 border-b border-white/[0.07] px-4 py-4">
            <span
              aria-hidden
              className="grid size-14 shrink-0 place-items-center rounded-2xl bg-accent text-xl font-bold text-white"
            >
              {(profile?.nickname ?? "?").slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold">
                {loading ? "…" : profile?.nickname}
              </p>
              <p className="muted truncate text-xs">
                {email ?? "почта загружается…"}
              </p>
            </div>
          </div>

          <div className="divide-y divide-white/[0.07]">
            <InfoRow label="Почта">
              {email ?? "—"}
            </InfoRow>
            <InfoRow label="Никнейм">
              {loading ? "…" : profile?.nickname ?? "—"}
            </InfoRow>
            <InfoRow label="Codeforces">
              {profile?.cf_handle ? (
                <a
                  href={`https://codeforces.com/profile/${profile.cf_handle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-accent"
                >
                  {profile.cf_handle} ↗
                </a>
              ) : (
                <span className="text-white/40">не привязан</span>
              )}
            </InfoRow>
            <InfoRow label="Цель">{profile?.goal ?? "—"} задач</InfoRow>
            <InfoRow label="В системе с">
              {profile?.created_at
                ? new Date(profile.created_at).toLocaleDateString("ru-RU", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })
                : "—"}
            </InfoRow>
          </div>
        </section>

        {/* Codeforces */}
        <section className="panel mt-3 p-4">
          <p className="muted mb-1 flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
            <HugeiconsIcon icon={TrophyIcon} className="size-4" />
            Привязка Codeforces
          </p>
          <p className="muted mb-3 text-sm">
            Хэндл из профиля нужен для импорта задач и графика рейтинга.
          </p>

          {!loading && !profile ? (
            <div className="flex flex-col items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5">
              <p className="text-sm font-medium text-rose-300">
                Профиль не загрузился
                {profileError ? `: ${profileError}` : ""} — привязка недоступна.
              </p>
              {profileError?.includes("permission denied") && (
                <p className="text-sm text-rose-200/90">
                  Фикс: выполни в SQL Editor Supabase файл{" "}
                  <code className="rounded bg-black/30 px-1.5 py-0.5">
                    supabase/migrations/003_grants.sql
                  </code>{" "}
                  — и жми кнопку ниже.
                </p>
              )}
              <Btn size="sm" variant="ghost" onClick={() => void reload()}>
                Загрузить профиль заново
              </Btn>
            </div>
          ) : profile?.cf_handle ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2.5">
                <span className="text-sm font-semibold">{profile.cf_handle}</span>
                {cfInfo && (
                  <span className="muted text-xs">
                    {cfInfo.rank ? `${cfInfo.rank} · ` : ""}рейтинг {cfInfo.rating ?? "—"} ·
                    пик {cfInfo.maxRating ?? "—"}
                  </span>
                )}
                <a
                  href={`https://codeforces.com/profile/${profile.cf_handle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="muted ml-auto text-xs font-medium text-accent"
                >
                  Профиль ↗
                </a>
              </div>
              <Btn variant="danger" size="md" className="self-start" onClick={() => void unlinkCf()}>
                Отвязать
              </Btn>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="grow">
                <Input
                  value={handle}
                  onChange={(e) => {
                    setHandle(e.target.value);
                    setCfError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.preventDefault();
                  }}
                  placeholder="tourist или ссылка на профиль"
                  aria-label="Хэндл Codeforces"
                  className="w-full"
                />
              </div>
              <ActionBtn
                variant="primary"
                size="lg"
                pendingLabel="Проверяю…"
                successLabel="Привязано"
                errorLabel="Ошибка — смотри ниже"
                onAction={linkCf}
              >
                Привязать
              </ActionBtn>
            </div>
          )}
          {cfError && (
            <p className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-sm font-medium text-rose-300">
              {cfError}
            </p>
          )}
          {cfWarn && !cfError && (
            <p className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-sm font-medium text-amber-300">
              {cfWarn}
            </p>
          )}
        </section>

        {/* Цель */}
        <section className="panel mt-3 p-4">
          <p className="muted mb-1 flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
            <HugeiconsIcon icon={Target01Icon} className="size-4" />
            Цель: задач к ВсОШ
          </p>
          <p className="muted mb-3 text-sm">
            Кольцо прогресса на главной считается от этого числа.
          </p>
          <div className="flex items-center gap-3">
            <div className="w-32">
              <Input
                type="number"
                inputMode="numeric"
                min={10}
                max={5000}
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                aria-label="Цель по задачам"
              />
            </div>
            <ActionBtn
              variant="primary"
              size="lg"
              disabled={!profile}
              pendingLabel="Сохраняю…"
              successLabel="Сохранено"
              onAction={saveGoal}
            >
              {savedGoal ? "Сохранено ✓" : "Сохранить"}
            </ActionBtn>
          </div>
          {goalError && (
            <p className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-sm font-medium text-rose-300">
              {goalError}
            </p>
          )}
          {goalError?.includes("schema cache") && (
            <p className="mt-2 text-sm text-rose-200/90">
              Фикс: выполни в SQL Editor Supabase файл{" "}
              <code className="rounded bg-black/30 px-1.5 py-0.5">
                supabase/migrations/004_profiles_repair.sql
              </code>{" "}
              — он добавит колонку и сбросит кэш схемы.
            </p>
          )}
        </section>

        {/* PWA-подсказка */}
        <section className="panel mt-3 p-4">
          <p className="muted mb-2 flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
            <HugeiconsIcon icon={Share01Icon} className="size-4" />
            На экран «Домой» (iPhone)
          </p>
          <ol className="muted flex list-decimal flex-col gap-1.5 pl-5 text-sm">
            <li>Открой это приложение в Safari.</li>
            <li>
              Нажми «Поделиться»{" "}
              <span className="inline-block align-middle">
                <HugeiconsIcon icon={Share01Icon} className="size-4" />
              </span>{" "}
              внизу экрана.
            </li>
            <li>Выбери «На экран “Домой”» → «Добавить».</li>
          </ol>
          <p className="muted mt-2 text-sm">
            Приложение откроется на весь экран, без адресной строки, и будет работать
            офлайн.
          </p>
        </section>

        {/* Выход */}
        <div className="mt-5">
          <Btn
            variant="ghost"
            size="lg"
            full
            disabled={signingOut}
            onClick={() => void signOut()}
          >
            <HugeiconsIcon icon={Logout01Icon} className="size-4" />
            {signingOut ? "Выходим…" : "Выйти из аккаунта"}
          </Btn>
        </div>

        <p className="muted mt-6 flex items-center justify-center gap-1.5 text-center text-xs">
          <HugeiconsIcon icon={User02Icon} className="size-3.5" />
          ВсОШ Дневник · аккаунт защищён Supabase Auth
        </p>
      </div>
    </AppFrame>
  );
}
