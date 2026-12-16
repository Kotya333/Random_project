"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { HugeiconsIcon } from "@hugeicons/react";
import { LockPasswordIcon, Mail01Icon } from "@hugeicons/core-free-icons";
import { GlassActionButton, GlassButton } from "@/components/liquid-glass";
import { GlassInput, GlassInputError } from "@/components/liquid-glass/glass-input";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";
import { ruAuthError } from "@/lib/ru-auth-error";

const NO_ENV_MSG =
  "Сайт собран без переменных Supabase. Добавь в Vercel NEXT_PUBLIC_SUPABASE_URL и NEXT_PUBLIC_SUPABASE_ANON_KEY и нажми Redeploy.";

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/";
  const supabase = createClient();
  const formRef = useRef<HTMLFormElement>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [showResend, setShowResend] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  // Ошибка из ссылки подтверждения почты (/auth/confirm → /login?error=...)
  const urlError = searchParams.get("error");
  useEffect(() => {
    if (!urlError) return;
    setServerError(ruAuthError(urlError));
    setShowResend(true);
  }, [urlError]);

  /** Повторная отправка письма с подтверждением. */
  async function resendConfirmation() {
    setInfo(null);
    const email = String(new FormData(formRef.current!).get("email") ?? "").trim();
    if (!email) {
      setServerError("Введи почту — на неё отправлю письмо повторно");
      return;
    }
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        // Корень текущего сайта: шаблон сам добавит /auth/confirm, а старый
        // шаблон получит рабочий редирект вместо localhost.
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) {
        setServerError(ruAuthError(error.message));
        return;
      }
      setServerError(null);
      setInfo("Письмо отправлено ещё раз — проверь почту и папку «Спам».");
    } finally {
      setResending(false);
    }
  }

  async function signIn() {
    setServerError(null);
    setInfo(null);
    if (!supabaseConfigured) {
      setServerError(NO_ENV_MSG);
      throw new Error(NO_ENV_MSG);
    }
    const fd = new FormData(formRef.current!);
    const email = String(fd.get("email") ?? "").trim();
    const password = String(fd.get("password") ?? "");

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      const msg = ruAuthError(error.message);
      setServerError(msg);
      // Почта не подтверждена — даём кнопку «отправить письмо повторно».
      if (error.message.toLowerCase().includes("not confirmed")) setShowResend(true);
      throw new Error(msg);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="panel-strong w-full max-w-md p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <span
            aria-hidden
            className="grid size-12 place-items-center rounded-2xl bg-accent font-mono text-sm font-bold text-white shadow-lg shadow-accent/30"
          >
            {"</>"}
          </span>
          <h1 className="page-title mt-4">С возвращением</h1>
          <p className="muted mt-1.5 text-sm">
            Дневник олимпиадника: задачи, туры и прогресс к ВсОШ
          </p>
        </div>

        {!supabaseConfigured && (
          <p className="mt-4 rounded-xl bg-amber-500/15 px-3 py-2.5 text-center text-sm font-medium text-amber-700 dark:text-amber-400">
            {NO_ENV_MSG}
          </p>
        )}

        <form
          ref={formRef}
          onSubmit={(e) => e.preventDefault()}
          className="mt-7 flex flex-col gap-4"
        >
          <Field name="email">
            <FieldLabel>Почта</FieldLabel>
            <GlassInput
              size="lg"
              type="email"
              name="email"
              required
              autoComplete="email"
              inputMode="email"
              placeholder="you@example.com"
              clearable={false}
              start={<HugeiconsIcon icon={Mail01Icon} />}
              className="w-full"
            />
            <GlassInputError match="typeMismatch">Введи корректный email</GlassInputError>
          </Field>

          <Field name="password">
            <FieldLabel>Пароль</FieldLabel>
            <GlassInput
              size="lg"
              type="password"
              name="password"
              required
              minLength={6}
              autoComplete="current-password"
              placeholder="••••••••"
              clearable={false}
              start={<HugeiconsIcon icon={LockPasswordIcon} />}
              className="w-full"
            />
            <GlassInputError match="valueMissing">Введите пароль</GlassInputError>
          </Field>

          {serverError && (
            <p className="text-center text-sm font-medium text-rose-600 dark:text-rose-400">
              {serverError}
            </p>
          )}
          {info && (
            <p className="text-center text-sm font-medium text-emerald-600 dark:text-emerald-400">
              {info}
            </p>
          )}
          {showResend && (
            <GlassButton
              type="button"
              size="md"
              material="tinted"
              className="mx-auto bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
              disabled={resending}
              onClick={() => void resendConfirmation()}
            >
              {resending ? "Отправляю…" : "Отправить письмо повторно"}
            </GlassButton>
          )}

          <GlassActionButton
            size="lg"
            material="tinted"
            className="mt-1 w-full bg-accent text-white"
            pendingLabel="Входим…"
            errorLabel="Не получилось — повтори"
            onAction={signIn}
            sweep={{
              from: "top",
              colors: ["#3b0a1e", "#e11d64", "#ff2d6f", "#ff85b3"],
              change: () => {
                router.push(next);
                router.refresh();
              },
            }}
          >
            Войти
          </GlassActionButton>
        </form>

        <p className="muted mt-6 text-center text-sm">
          Ещё нет аккаунта?{" "}
          <Link
            href="/register"
            className="font-semibold text-accent"
          >
            Регистрация
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginInner />
    </Suspense>
  );
}
