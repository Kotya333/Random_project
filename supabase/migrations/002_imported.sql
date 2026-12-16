-- Миграция: задачи, импортированные с Codeforces по хэндлу,
-- не участвуют в ручном дневнике (стрик, цель, список «Мои»),
-- но считаются в статистике.
-- Выполни в SQL Editor твоего проекта Supabase.

alter table public.problems
  add column if not exists imported boolean not null default false;

create index if not exists problems_user_imported_idx
  on public.problems (user_id, imported);
