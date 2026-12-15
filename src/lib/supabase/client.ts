import { createBrowserClient } from "@supabase/ssr";

/**
 * Заданы ли переменные Supabase в сборке (NEXT_PUBLIC_* инлайнятся на build).
 * Если false — на Vercel не добавлены env-переменные.
 */
export const supabaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder")
);

let client: ReturnType<typeof createBrowserClient> | null = null;

/**
 * Единый браузерный клиент Supabase.
 * Заглушки на случай сборки без env — в проде на Vercel переменные задаются
 * в настройках проекта и подставляются при build.
 */
export function createClient() {
  if (client) return client;
  client = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key"
  );
  return client;
}
