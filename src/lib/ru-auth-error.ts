/** Перевод частых ошибок Supabase Auth на русский. */
export function ruAuthError(message: string): string {
  const m = message.toLowerCase();
  // Сетевые сбои: "Load failed" (iOS), "Failed to fetch" и т.п.
  if (
    m.includes("load failed") ||
    m.includes("failed to fetch") ||
    m.includes("fetch failed") ||
    m.includes("networkerror") ||
    m.includes("econnrefused") ||
    m.includes("enotfound") ||
    m.includes("dns")
  )
    return "Сервер недоступен: проверь интернет на телефоне и переменные NEXT_PUBLIC_SUPABASE_* в Vercel (после добавления нужен Redeploy)";
  if (m.includes("invalid login")) return "Неверный email или пароль";
  if (m.includes("already registered")) return "Такой email уже зарегистрирован";
  if (m.includes("password")) return "Пароль должен быть не короче 6 символов";
  if (m.includes("fetch failed") || m.includes("network"))
    return "Нет связи с Codeforces — проверь интернет и повтори";
  if (
    m.includes("rate limit") ||
    m.includes("too many") ||
    m.includes("security purposes") ||
    m.includes("limit exceeded")
  )
    return "Codeforces временно ограничил запросы — подожди пару секунд и повтори";
  if (m.includes("email not confirmed")) return "Подтверди почту по ссылке из письма";
  if (m.includes("signup") || m.includes("confirm"))
    return "Не удалось зарегистрироваться, попробуй ещё раз";
  // Подтверждение почты: устевшая/повторно открытая ссылка.
  if (
    m.includes("link is invalid") ||
    m.includes("has expired") ||
    m.includes("otp_expired") ||
    m.includes("token has expired") ||
    m.includes("otp")
  )
    return "Ссылка подтверждения устарела или уже открыта. Запроси новую письмом (кнопка ниже) — или просто войди, если почта уже подтверждена.";
  return message;
}
