-- Learning Lab: Supabase tables.
-- Run once in the Supabase dashboard: SQL Editor › New query › paste this file › Run.
-- Every table has row-level security, so a signed-in parent can only read and write their own family's rows.
-- The site uses only the public "anon" key; never put the service_role key in the site.

create table if not exists public.children (
  id uuid primary key,
  parent_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  grade text not null,
  avatar text,
  created_at timestamptz not null default now()
);

-- One snapshot of each child's progress (the same data the browser keeps).
create table if not exists public.progress (
  child_id uuid primary key references public.children (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Every answered question.
create table if not exists public.attempts (
  id bigint generated always as identity primary key,
  child_id uuid not null references public.children (id) on delete cascade,
  module text not null,
  topic text,
  question_key text,
  correct boolean not null,
  chosen int,
  at timestamptz not null default now()
);
create index if not exists attempts_child_at on public.attempts (child_id, at desc);

-- Check-ups and full tests.
create table if not exists public.test_results (
  id bigint generated always as identity primary key,
  child_id uuid not null references public.children (id) on delete cascade,
  test_id text not null,
  title text,
  score int not null,
  total int not null,
  passed boolean,
  detail jsonb,
  at timestamptz not null default now()
);
create index if not exists test_results_child_at on public.test_results (child_id, at desc);

-- Books read.
create table if not exists public.reading_log (
  id bigint generated always as identity primary key,
  child_id uuid not null references public.children (id) on delete cascade,
  day date not null,
  title text not null,
  author text,
  minutes int not null default 0,
  how text,
  note text,
  created_at timestamptz not null default now()
);

-- Questions a parent adds from the site (same JSON shape as the files in content/).
create table if not exists public.custom_questions (
  id bigint generated always as identity primary key,
  parent_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  list_key text not null,
  item jsonb not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.children enable row level security;
alter table public.progress enable row level security;
alter table public.attempts enable row level security;
alter table public.test_results enable row level security;
alter table public.reading_log enable row level security;
alter table public.custom_questions enable row level security;

-- A child row belongs to the signed-in parent.
drop policy if exists "own children" on public.children;
create policy "own children" on public.children
  for all using (parent_id = auth.uid()) with check (parent_id = auth.uid());

drop policy if exists "own questions" on public.custom_questions;
create policy "own questions" on public.custom_questions
  for all using (parent_id = auth.uid()) with check (parent_id = auth.uid());

-- Rows about a child belong to that child's parent.
create or replace function public.is_my_child(c uuid) returns boolean
  language sql stable security definer set search_path = public as
  $$ select exists (select 1 from public.children where id = c and parent_id = auth.uid()) $$;

drop policy if exists "own progress" on public.progress;
create policy "own progress" on public.progress
  for all using (public.is_my_child(child_id)) with check (public.is_my_child(child_id));

drop policy if exists "own attempts" on public.attempts;
create policy "own attempts" on public.attempts
  for all using (public.is_my_child(child_id)) with check (public.is_my_child(child_id));

drop policy if exists "own tests" on public.test_results;
create policy "own tests" on public.test_results
  for all using (public.is_my_child(child_id)) with check (public.is_my_child(child_id));

drop policy if exists "own reading" on public.reading_log;
create policy "own reading" on public.reading_log
  for all using (public.is_my_child(child_id)) with check (public.is_my_child(child_id));

-- Handy views for a parent report in the Supabase table editor (they respect the policies above).
create or replace view public.daily_summary with (security_invoker = true) as
  select c.name, a.module, (a.at at time zone 'America/Toronto')::date as day,
         count(*) as answered, count(*) filter (where a.correct) as right
  from public.attempts a join public.children c on c.id = a.child_id
  group by 1, 2, 3;
