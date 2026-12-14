-- Контент факультетів + версії опитувальника (виконати в SQL Editor після schema.sql)

-- —— Факультети ——
create table if not exists public.faculties (
  slug text primary key,
  name text not null,
  short_name text not null,
  description text not null default '',
  dean text not null default '',
  founded_note text not null default '',
  scale text not null default '',
  alumni text not null default '',
  research_areas text not null default '',
  facilities text not null default '',
  mobility text not null default '',
  contacts jsonb not null default '{}'::jsonb,
  applicant_links jsonb not null default '[]'::jsonb,
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);

-- —— Кафедри ——
create table if not exists public.departments (
  id text primary key,
  faculty_slug text not null references public.faculties (slug) on delete cascade,
  name text not null,
  description text not null default '',
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);

create index if not exists departments_faculty_slug_idx
  on public.departments (faculty_slug);

-- —— Програми ——
create table if not exists public.programs (
  id text primary key,
  department_id text not null references public.departments (id) on delete cascade,
  code text not null,
  name text not null,
  anchor text not null,
  specialty_title text,
  qualification text,
  guarantor text,
  short_description text not null default '',
  sections jsonb not null default '{}'::jsonb,
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);

create index if not exists programs_department_id_idx
  on public.programs (department_id);

-- —— Ревізії опитувальника (draft / published / archived) ——
create table if not exists public.quiz_revisions (
  id uuid primary key default gen_random_uuid(),
  faculty_slug text not null references public.faculties (slug) on delete cascade,
  status text not null check (status in ('draft', 'published', 'archived')),
  start_node_id text not null,
  label text,
  created_at timestamptz not null default now(),
  published_at timestamptz,
  created_by uuid references auth.users (id) on delete set null
);

create unique index if not exists quiz_revisions_one_draft_per_faculty
  on public.quiz_revisions (faculty_slug)
  where status = 'draft';

create unique index if not exists quiz_revisions_one_published_per_faculty
  on public.quiz_revisions (faculty_slug)
  where status = 'published';

create index if not exists quiz_revisions_faculty_status_idx
  on public.quiz_revisions (faculty_slug, status);

-- —— Вузли дерева (у межах ревізії) ——
create table if not exists public.quiz_nodes (
  revision_id uuid not null references public.quiz_revisions (id) on delete cascade,
  id text not null,
  type text not null check (type in ('question', 'result')),
  question_text text,
  options jsonb not null default '[]'::jsonb,
  result_program_ids jsonb,
  explanation text,
  primary key (revision_id, id),
  constraint quiz_nodes_question_has_text check (
    type <> 'question' or (question_text is not null and length(trim(question_text)) > 0)
  ),
  constraint quiz_nodes_result_has_programs check (
    type <> 'result' or (result_program_ids is not null)
  )
);

create index if not exists quiz_nodes_revision_id_idx
  on public.quiz_nodes (revision_id);

-- RLS
alter table public.faculties enable row level security;
alter table public.departments enable row level security;
alter table public.programs enable row level security;
alter table public.quiz_revisions enable row level security;
alter table public.quiz_nodes enable row level security;

grant all on table public.faculties to postgres, service_role;
grant all on table public.departments to postgres, service_role;
grant all on table public.programs to postgres, service_role;
grant all on table public.quiz_revisions to postgres, service_role;
grant all on table public.quiz_nodes to postgres, service_role;

-- Публічне читання контенту (сайт може йти через service role; grant для сумісності)
grant select on table public.faculties to anon, authenticated;
grant select on table public.departments to anon, authenticated;
grant select on table public.programs to anon, authenticated;
grant select on table public.quiz_revisions to anon, authenticated;
grant select on table public.quiz_nodes to anon, authenticated;
