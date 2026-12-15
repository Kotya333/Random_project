"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  LockPasswordIcon,
  Mail01Icon,
  UserIcon,
} from "@hugeicons/core-free-icons";
import { GlassActionButton } from "@/components/liquid-glass";
import { GlassInput, GlassInputError } from "@/components/liquid-glass/glass-input";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";
import { ruAuthError } from "@/lib/ru-auth-error";

const NO_ENV_MSG =
  "Сайт собран без переменных Supabase. Добавь в Vercel NEXT_PUBLIC_SUPABASE_URL и NEXT_PUBLIC_SUPABASE_ANON_KEY и нажми Redeploy.";

export default function RegisterPage() {
  const router = useRouter();
  const supabase = createClient();
  const formRef = useRef<HTMLFormElement>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState(false);

  async function signUp() {
    setServerError(null);
    if (!supabaseConfigured) {
      setServerError(NO_ENV_MSG);
      throw new Error(NO_ENV_MSG);
    }
    const fd = new FormData(formRef.current!);
    const nickname = String(fd.get("nickname") ?? "").trim();
    const email = String(fd.get("email") ?? "").trim();
    const password = String(fd.get("password") ?? "");

    if (nickname.length < 2) {
      const msg = "Никнейм — минимум 2 символа";
      setServerError(msg);
      throw new Error(msg);
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { nickname },
        // Письмо уйдёт с редиректом на текущий сайт, а не на дефолтный
        // localhost из настроек Supabase.
        emailRedirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
      },
    });
    if (error) {
      const msg = ruAuthError(error.message);
      setServerError(msg);
      throw new Error(msg);
    }

    if (data.session) {
      // Подтверждение почты выключено — сразу заходим.
      router.push("/");
      router.refresh();
    } else {
      setEmailSent(true);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="panel-strong w-full max-w-md p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <span
            aria-hidden
            className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-sky-500 to-fuchsia-500 font-mono text-sm font-bold text-white shadow-lg shadow-sky-500/30"
          >
            {"</>"}
          </span>
          <h1 className="page-title mt-4">Новый аккаунт</h1>
          <p className="muted mt-1.5 text-sm">
            Почта, никнейм и пароль — и можно вести дневник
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
          <Field name="nickname">
            <FieldLabel>Никнейм</FieldLabel>
            <GlassInput
              size="lg"
              type="text"
              name="nickname"
              required
              minLength={2}
              maxLength={32}
              autoComplete="nickname"
              placeholder="tourist2026"
              clearable={false}
              start={<HugeiconsIcon icon={UserIcon} />}
              className="w-full"
            />
            <GlassInputError match="valueMissing">Придумай никнейм</GlassInputError>
          </Field>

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
              autoComplete="new-password"
              placeholder="Минимум 6 символов"
              clearable={false}
              start={<HugeiconsIcon icon={LockPasswordIcon} />}
              className="w-full"
            />
            <GlassInputError match="tooShort">Минимум 6 символов</GlassInputError>
          </Field>

          {serverError && (
            <p className="text-center text-sm font-medium text-rose-600 dark:text-rose-400">
              {serverError}
            </p>
          )}
          {emailSent && (
            <p className="text-center text-sm font-medium text-emerald-600 dark:text-emerald-400">
              Письмо с подтверждением отправлено на почту — открой ссылку и войди.
            </p>
          )}

          <GlassActionButton
            size="lg"
            material="tinted"
            className="mt-1 w-full bg-blue-600 text-white"
            pendingLabel="Создаём аккаунт…"
            successLabel={emailSent ? "Письмо отправлено" : "Готово"}
            errorLabel="Не получилось — повтори"
            onAction={signUp}
          >
            Зарегистрироваться
          </GlassActionButton>
        </form>

        <p className="muted mt-6 text-center text-sm">
          Уже есть аккаунт?{" "}
          <Link href="/login" className="font-semibold text-blue-600 dark:text-blue-400">
            Войти
          </Link>
        </p>
      </div>
    </div>
  );
}
