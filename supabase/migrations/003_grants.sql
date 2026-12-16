-- Миграция: явные права для таблиц приложения.
-- С 30.10.2026 Supabase больше НЕ выдаёт гранты на новые таблицы в public
-- автоматически (изменение Data API) — без этих строк клиент получает
-- 42501 "permission denied for table ...".
-- Выполни в SQL Editor твоего проекта Supabase.

grant usage on schema public to authenticated;

grant select, insert, update, delete
  on table public.profiles to authenticated;

grant select, insert, update, delete
  on table public.problems to authenticated;

grant select, insert, update, delete
  on table public.events to authenticated;

-- anon специально НЕ получает ничего: все страницы требуют входа,
-- а профили/задачи/события — приватные данные.
-- RLS-политики (profiles_select_own и т.д.) остаются как были.
