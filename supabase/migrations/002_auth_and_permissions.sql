-- Выполните после 001_init.sql. Без этих GRANT политики RLS не дают доступа к таблицам.
-- Права выдаются только authenticated; RLS по-прежнему ограничивает все строки владельцем.
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.profiles, public.tasks, public.contests to authenticated;

-- Профиль создаётся на сервере в момент регистрации, даже если email ещё не подтверждён.
create or replace function public.handle_new_olymp_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, nickname)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'nickname'), ''), nullif(split_part(new.email, '@', 1), ''), 'олимпиадник')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_olymp_user() from public;
drop trigger if exists on_olymp_auth_user_created on auth.users;
create trigger on_olymp_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_olymp_user();

-- Аккаунты, созданные до установки триггера, восстанавливаются при входе:
-- приложение создаёт недостающий профиль от имени вошедшего пользователя через RLS.
