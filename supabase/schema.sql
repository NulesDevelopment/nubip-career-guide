-- НУБіП Career Guide — схема БД (MVP)
-- Виконайте в SQL Editor проєкту Supabase.
-- Далі також виконайте supabase/schema-content.sql (факультети / кафедри / quiz)
-- і npm run seed:content

-- Проходження опитувальника
create table if not exists public.quiz_submissions (
  id uuid primary key default gen_random_uuid(),
  faculty_slug text not null,
  program_ids text[] not null,
  department_ids text[] not null default '{}',
  email text not null,
  first_name text not null,
  last_name text not null,
  result_node_id text not null,
  answer_path jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists quiz_submissions_faculty_slug_idx
  on public.quiz_submissions (faculty_slug);

create index if not exists quiz_submissions_created_at_idx
  on public.quiz_submissions (created_at desc);

-- Ролі: super_admin — увесь сайт; faculty_admin — один факультет.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('super_admin', 'faculty_admin')),
  faculty_slug text,
  created_at timestamptz not null default now(),
  constraint profiles_faculty_admin_has_faculty check (
    (role = 'super_admin' and faculty_slug is null)
    or (role = 'faculty_admin' and faculty_slug is not null)
  )
);

-- RLS: публічний anon-доступ закритий; запис іде через service role з API.
alter table public.quiz_submissions enable row level security;
alter table public.profiles enable row level security;

-- Права для ролей PostgREST (без GRANT insert падає з 42501 навіть для secret key).
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all on table public.quiz_submissions to postgres, service_role;
grant all on table public.profiles to postgres, service_role;
-- anon/authenticated: без політик RLS нічого не пройде; grant лише для сумісності схеми.
grant select, insert on table public.quiz_submissions to anon, authenticated;
grant select on table public.profiles to authenticated;

-- Немає політик для anon у MVP —
-- доступ до profiles/quiz_submissions для адмінки йде через SUPABASE_SERVICE_ROLE_KEY на сервері.

-- -----------------------------------------------------------------------------
-- Перший super_admin (одноразово вручну):
-- 1) Authentication → Users → Add user (email + password) АБО зареєструйте себе.
-- 2) Скопіюйте UUID користувача і виконайте:
--
-- insert into public.profiles (id, role, faculty_slug)
-- values ('USER_UUID_HERE', 'super_admin', null);
--
-- Далі нових адмінів запрошуйте з /admin/users (inviteUserByEmail).
--
-- Порада: вбудована пошта Supabase Auth має низький ліміт на Free.
-- Для надійних запрошень: Project Settings → Auth → SMTP Settings → Resend.
-- Також додайте Redirect URL: https://ваш-домен/admin/auth/callback
-- -----------------------------------------------------------------------------

-- Міграція з раннього MVP (якщо таблиця вже існувала зі specialty_ids):
-- alter table public.quiz_submissions rename column specialty_ids to program_ids;
-- alter table public.quiz_submissions add column if not exists department_ids text[] not null default '{}';
