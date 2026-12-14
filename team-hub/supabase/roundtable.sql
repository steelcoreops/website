-- Steel Core Team Hub: Roundtable (shared wheel for filming).
-- Run once in the Supabase SQL editor, after schema.sql. Safe to run again.
--
-- One row holds the live session: which topics are covered, where the wheel points, the
-- current prompt and the timer. Every open screen listens to this row through Realtime, so
-- whoever presses Spin on their own laptop moves the wheel on everyone's screen, including
-- the one being shared on Zoom. Only the Steel Core team (admins) can read or change it.

create table if not exists public.roundtable (
  id text primary key default 'main',
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);

create or replace function public.touch_roundtable()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  new.updated_by = coalesce(auth.uid(), new.updated_by);
  return new;
end;
$$;

drop trigger if exists roundtable_touch on public.roundtable;
create trigger roundtable_touch
  before insert or update on public.roundtable
  for each row execute function public.touch_roundtable();

alter table public.roundtable enable row level security;

drop policy if exists "roundtable admin read" on public.roundtable;
drop policy if exists "roundtable admin insert" on public.roundtable;
drop policy if exists "roundtable admin update" on public.roundtable;
create policy "roundtable admin read" on public.roundtable
  for select to authenticated using (public.is_admin());
create policy "roundtable admin insert" on public.roundtable
  for insert to authenticated with check (public.is_admin());
create policy "roundtable admin update" on public.roundtable
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- This project does not grant table access by default (see the grants in schema.sql).
grant select, insert, update on public.roundtable to authenticated;
grant all on public.roundtable to service_role;

insert into public.roundtable (id) values ('main') on conflict (id) do nothing;

-- Send changes to open screens straight away.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'roundtable'
  ) then
    alter publication supabase_realtime add table public.roundtable;
  end if;
end;
$$;
