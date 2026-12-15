/** Перевод частых ошибок Supabase Auth на русский. */
export function ruAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "Неверный email или пароль";
  if (m.includes("already registered")) return "Такой email уже зарегистрирован";
  if (m.includes("password")) return "Пароль должен быть не короче 6 символов";
  if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes"))
    return "Слишком много попыток — подожди минуту";
  if (m.includes("email not confirmed")) return "Подтверди почту по ссылке из письма";
  if (m.includes("signup") || m.includes("confirm"))
    return "Не удалось зарегистрироваться, попробуй ещё раз";
  return message;
}
