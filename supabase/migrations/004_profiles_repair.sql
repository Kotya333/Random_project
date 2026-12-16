-- Миграция: чинит таблицу profiles и кэш схемы PostgREST.
-- Симптомы:
--   * "could not find the 'goal' column of 'profiles' in the schema cache"
--     при сохранении цели — колонки нет ИЛИ кэш схемы устарел;
--   * "permission denied for table ..." — нет грантов (см. также 003).
-- Файл идемпотентный: выполняй сколько угодно раз в SQL Editor Supabase.

-- 1) Колонки, которые нужны приложению (если каких-то нет — добавляем).
alter table public.profiles
  add column if not exists goal integer not null default 300;
alter table public.profiles
  add column if not exists cf_handle text;
alter table public.profiles
  add column if not exists created_at timestamptz not null default now();

-- Ограничение goal > 0 — только если его ещё нет.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_goal_check' and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_goal_check check (goal > 0);
  end if;
end $$;

-- 2) Гранты (дубль 003 — безвредно, закрывает случай, если 003 не выполнялся).
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.problems to authenticated;
grant select, insert, update, delete on table public.events to authenticated;

-- 3) Сброс кэша схемы PostgREST: без этого сообщение
--    "not found in the schema cache" может остаться даже после добавления
--    колонки.
notify pgrst, 'reload schema';
