"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Logout01Icon,
  Share01Icon,
  Target01Icon,
  TrophyIcon,
} from "@hugeicons/core-free-icons";
import { GlassActionButton, GlassButton } from "@/components/liquid-glass";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { AppFrame } from "@/components/app-frame";
import { createClient } from "@/lib/supabase/client";
import { useProfile } from "@/lib/use-profile";
import type { CfUserInfo } from "@/lib/cf";

export default function SettingsPage() {
  const router = useRouter();
  const supabase = createClient();
  const { profile, setProfile, loading } = useProfile();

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

  async function linkCf() {
    setCfError(null);
    const h = handle.trim();
    if (!h) return;
    const res = await fetch(`/api/cf/user?handle=${encodeURIComponent(h)}`);
    const data = await res.json();
    if (!res.ok) {
      const msg = data.error ?? "Не удалось найти хэндл";
      setCfError(msg);
      throw new Error(msg);
    }
    const info = data as CfUserInfo;
    const { error } = await supabase
      .from("profiles")
      .update({ cf_handle: info.handle })
      .eq("id", profile!.id);
    if (error) {
      setCfError(error.message);
      throw new Error(error.message);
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
        <h1 className="page-title">Настройки</h1>

        {/* Профиль */}
        <section className="panel mt-5 p-4">
          <p className="muted mb-3 text-xs font-semibold uppercase tracking-wide">Профиль</p>
          <div className="flex items-center gap-4">
            <span
              aria-hidden
              className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-sky-500 to-fuchsia-500 text-lg font-bold text-white shadow-lg shadow-sky-500/30"
            >
              {(profile?.nickname ?? "?").slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-base font-semibold">
                {loading ? "…" : profile?.nickname}
              </p>
              <p className="muted text-xs">Регистрация: дневник олимпиадника</p>
            </div>
          </div>
        </section>

        {/* Codeforces */}
        <section className="panel mt-3 p-4">
          <p className="muted mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
            <HugeiconsIcon icon={TrophyIcon} className="size-4" />
            Аккаунт Codeforces
          </p>
          <p className="muted mb-3 text-sm">
            Привяжи хэндл — в статистике появится график рейтинга, а в дневнике будут
            подтягиваться задачи по ссылкам.
          </p>

          {profile?.cf_handle ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3 rounded-xl bg-black/[0.04] px-3 py-2.5 dark:bg-white/[0.08]">
                <span className="text-sm font-semibold">{profile.cf_handle}</span>
                {cfInfo && (
                  <span className="muted text-xs">
                    {cfInfo.rank ? `${cfInfo.rank} · ` : ""}
                    рейтинг {cfInfo.rating ?? "—"} · пик {cfInfo.maxRating ?? "—"}
                  </span>
                )}
                <a
                  href={`https://codeforces.com/profile/${profile.cf_handle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="muted ml-auto text-xs font-medium text-blue-600 dark:text-blue-400"
                >
                  Профиль ↗
                </a>
              </div>
              <GlassButton
                size="md"
                material="tinted"
                className="self-start bg-rose-600 text-white"
                onClick={() => void unlinkCf()}
              >
                Отвязать
              </GlassButton>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="grow">
                <GlassInput
                  size="lg"
                  value={handle}
                  onValueChange={(v) => {
                    setHandle(v);
                    setCfError(null);
                  }}
                  placeholder="tourist"
                  aria-label="Хэндл Codeforces"
                  clearLabel="Очистить хэндл"
                  className="w-full"
                />
              </div>
              <GlassActionButton
                size="lg"
                material="tinted"
                className="bg-blue-600 text-white"
                pendingLabel="Проверяю…"
                successLabel="Привязано"
                errorLabel="Не найден"
                onAction={linkCf}
              >
                Привязать
              </GlassActionButton>
            </div>
          )}
          {cfError && (
            <p className="mt-3 text-sm font-medium text-rose-600 dark:text-rose-400">
              {cfError}
            </p>
          )}
        </section>

        {/* Цель */}
        <section className="panel mt-3 p-4">
          <p className="muted mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
            <HugeiconsIcon icon={Target01Icon} className="size-4" />
            Цель: задач к ВсОШ
          </p>
          <p className="muted mb-3 text-sm">
            Сколько задач хочется решить всего — кольцо прогресса на главной считается
            от этого числа.
          </p>
          <div className="flex items-center gap-3">
            <div className="w-32">
              <GlassInput
                size="lg"
                type="number"
                inputMode="numeric"
                min={10}
                max={5000}
                value={goal}
                onValueChange={setGoal}
                aria-label="Цель по задачам"
                className="w-full"
              />
            </div>
            <GlassButton
              size="lg"
              material="tinted"
              className="bg-blue-600 text-white"
              onClick={() => void saveGoal()}
            >
              {savedGoal ? "Сохранено ✓" : "Сохранить"}
            </GlassButton>
          </div>
        </section>

        {/* PWA-подсказка */}
        <section className="panel mt-3 p-4">
          <p className="muted mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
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
            офлайн — оболочка и открытые ранее страницы кэшируются.
          </p>
        </section>

        {/* Выход */}
        <div className="mt-5">
          <GlassButton
            size="lg"
            material="tinted"
            className="w-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
            disabled={signingOut}
            onClick={() => void signOut()}
            icon={<HugeiconsIcon icon={Logout01Icon} />}
          >
            {signingOut ? "Выходим…" : "Выйти из аккаунта"}
          </GlassButton>
        </div>
      </div>
    </AppFrame>
  );
}
