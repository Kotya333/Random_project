-- ============================================================
-- ВсОШ Дневник — схема Supabase
-- Выполнишь этот файл целиком в SQL Editor твоего проекта.
-- ============================================================

-- ---------- Профили ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null unique check (char_length(nickname) between 2 and 32),
  cf_handle text,
  goal integer not null default 300 check (goal > 0),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

-- ---------- Решённые задачи ----------
create table if not exists public.problems (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  source text not null default 'codeforces' check (source in ('codeforces', 'manual')),
  contest_id bigint,
  problem_index text,
  name text not null,
  rating integer check (rating is null or (rating >= 800 and rating <= 4000)),
  tags text[] not null default '{}',
  verdict text not null default 'OK',
  url text,
  solved_at date not null default current_date,
  note text,
  -- true = импортировано с Codeforces по хэндлу (попадает в статистику,
  -- но не в ручной дневник/стрик/цель); false = добавлено вручную
  imported boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists problems_user_solved_at_idx
  on public.problems (user_id, solved_at desc);
create index if not exists problems_user_rating_idx
  on public.problems (user_id, rating);

alter table public.problems enable row level security;

create policy "problems_select_own" on public.problems
  for select using (auth.uid() = user_id);
create policy "problems_insert_own" on public.problems
  for insert with check (auth.uid() = user_id);
create policy "problems_update_own" on public.problems
  for update using (auth.uid() = user_id);
create policy "problems_delete_own" on public.problems
  for delete using (auth.uid() = user_id);

-- ---------- Туры, демки, олимпиады ----------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('tour', 'demke', 'olympiad', 'team', 'vsh5')),
  title text not null,
  date date not null default current_date,
  duration_min integer,
  place text,
  score integer,
  max_score integer,
  rating_delta integer,
  url text,
  note text,
  is_active boolean not null default false,
  started_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists events_user_date_idx
  on public.events (user_id, date desc);

alter table public.events enable row level security;

create policy "events_select_own" on public.events
  for select using (auth.uid() = user_id);
create policy "events_insert_own" on public.events
  for insert with check (auth.uid() = user_id);
create policy "events_update_own" on public.events
  for update using (auth.uid() = user_id);
create policy "events_delete_own" on public.events
  for delete using (auth.uid() = user_id);

-- ---------- Гранты ----------
-- С 30.10.2026 Supabase не выдаёт права на новые таблицы автоматически:
-- без этих строк Data API отдаёт 42501 permission denied for table.
-- anon не получает ничего — все страницы требуют входа.
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.problems to authenticated;
grant select, insert, update, delete on table public.events to authenticated;

-- ---------- Профиль при регистрации ----------
-- Никнейм из user_metadata приходит при sign-up, пароль сам по себе не хранит ничего.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, nickname)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'nickname', ''),
      'user_' || substr(new.id::text, 1, 8)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
