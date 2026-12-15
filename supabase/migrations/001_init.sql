-- Olymp Diary: схема базы для Supabase
-- Выполни этот файл в Supabase Dashboard → SQL Editor → Run

-- Профили (1-в-1 с auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null,
  cf_handle text,
  goal_date date,
  weekly_goal int not null default 10,
  created_at timestamptz not null default now()
);

-- Записи дневника: задачи, олимпиады, контесты, командные, демо-туры
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  source text not null default 'cf' check (source in ('cf','olympiad','contest','team','demo','other')),
  cf_url text,
  cf_contest_id int,
  cf_index text,
  rating int check (rating is null or (rating >= 800 and rating <= 3500)),
  tags text[] not null default '{}',
  verdict text not null default 'OK',
  solved_at date not null default current_date,
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- Контесты и туры целиком
create table if not exists public.contests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  contest_type text not null default 'contest' check (contest_type in ('cf','olympiad','contest','team','demo','other')),
  date date not null default current_date,
  score numeric,
  place int,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists tasks_user_date_idx on public.tasks(user_id, solved_at desc);
create index if not exists contests_user_date_idx on public.contests(user_id, date desc);

-- Row Level Security: каждый видит только свои данные
alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.contests enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "own tasks" on public.tasks;
create policy "own tasks" on public.tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own contests" on public.contests;
create policy "own contests" on public.contests
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
