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
import { ruAuthError } from "@/lib/ru-auth-error";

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
  const { profile, setProfile, loading } = useProfile();

  const [email, setEmail] = useState<string | null>(null);
  const [handle, setHandle] = useState("");
  const [cfInfo, setCfInfo] = useState<CfUserInfo | null>(null);
  const [cfError, setCfError] = useState<string | null>(null);
  const [goal, setGoal] = useState<string>("300");
  const [savedGoal, setSavedGoal] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (profile) {
      setHandle(profile.cf_handle ?? "");
      setGoal(String(profile.goal));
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

  /** Привязка хэндла.
   *  Валидация идёт через /api/cf/status — ТОТ ЖЕ запрос, что использует
   *  импорт в дневнике (та же ссылка → на Vercel отдаётся из кэша),
   *  поэтому «в дневнике работает, тут — нет» больше невозможно.
   *  user.info добираем сверху для рейтинга/ранга, его отказ — не критичен. */
  async function linkCf() {
    setCfError(null);
    const h = normalizeCfHandle(handle);
    if (!h) {
      const msg = "Похоже, это не хэндл Codeforces: нужен ник или ссылка на профиль";
      setCfError(msg);
      throw new Error(msg);
    }

    const statusUrl = `/api/cf/status?handle=${encodeURIComponent(h)}&count=500`;
    let statusError = "";
    let ok = false;
    try {
      const res = await fetch(statusUrl);
      if (res.ok) ok = true;
      else statusError = String((await res.json()).error ?? "");
    } catch {
      statusError = "fetch failed";
    }
    if (!ok) {
      const msg = ruAuthError(statusError || "Не удалось проверить хэндл у Codeforces");
      setCfError(msg);
      throw new Error(msg);
    }

    // Обогащение: рейтинг и ранг. Отказ — не беда, привязываемся всё равно.
    let info: CfUserInfo = {
      handle: h,
      rating: null,
      maxRating: null,
      rank: null,
      maxRank: null,
      contribution: 0,
    };
    try {
      const res = await fetch(`/api/cf/user?handle=${encodeURIComponent(h)}`);
      if (res.ok) info = (await res.json()) as CfUserInfo;
    } catch {
      /* без ранга */
    }

    const { error } = await supabase
      .from("profiles")
      .update({ cf_handle: info.handle })
      .eq("id", profile!.id);
    if (error) {
      const msg = `Хэндл проверен, но не сохранился в профиль: ${error.message}`;
      setCfError(msg);
      throw new Error(msg);
    }
    setProfile({ ...profile!, cf_handle: info.handle });
    setCfInfo(info);
  }

  async function unlinkCf() {
    setCfError(null);
    await supabase
      .from("profiles")
      .update({ cf_handle: null })
      .eq("id", profile!.id);
    setProfile({ ...profile!, cf_handle: null });
    setCfInfo(null);
    setHandle("");
  }

  async function saveGoal() {
    const g = Number(goal);
    if (!g || g < 10) return;
    await supabase.from("profiles").update({ goal: g }).eq("id", profile!.id);
    setProfile({ ...profile!, goal: g });
    setSavedGoal(true);
    setTimeout(() => setSavedGoal(false), 2000);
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

          {profile?.cf_handle ? (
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
            <p className="mt-3 text-sm font-medium text-rose-400">{cfError}</p>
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
              pendingLabel="Сохраняю…"
              successLabel="Сохранено"
              onAction={saveGoal}
            >
              {savedGoal ? "Сохранено ✓" : "Сохранить"}
            </ActionBtn>
          </div>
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
