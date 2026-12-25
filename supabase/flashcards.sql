-- Aghaaz Flashcards tables, for the same Supabase project as Aghaaz Portal.
-- Safe to run more than once. It only touches aghaaz_* objects and reads public.profiles.

create table if not exists public.aghaaz_active_chain_id (
  id text primary key default 'active_id',
  chain_id text not null
);

create table if not exists public.aghaaz_settings (
  id text primary key default 'settings_id',
  logo_url text,
  primary_color text,
  accent_color text,
  salesforce_active boolean,
  mailchimp_active boolean,
  slack_active boolean,
  email_alerts boolean,
  daily_summary boolean,
  sms_alerts boolean,
  assignment_alerts boolean
);

create table if not exists public.aghaaz_chains (
  id text primary key,
  name text not null,
  cards jsonb not null,
  created_at timestamptz default now()
);

create table if not exists public.aghaaz_leads (
  id text primary key,
  name text,
  company text,
  email text,
  phone text,
  choices jsonb,
  score integer,
  status text,
  timestamp text,
  duration_seconds integer,
  created_time timestamptz default now()
);
alter table public.aghaaz_leads add column if not exists duration_seconds integer;

-- True only for an active portal admin
create or replace function public.aghaaz_is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role::text = 'admin' and p.is_active
  );
$$;
revoke all on function public.aghaaz_is_admin() from public;
grant execute on function public.aghaaz_is_admin() to anon, authenticated;

alter table public.aghaaz_active_chain_id enable row level security;
alter table public.aghaaz_settings enable row level security;
alter table public.aghaaz_chains enable row level security;
alter table public.aghaaz_leads enable row level security;

revoke all on public.aghaaz_active_chain_id, public.aghaaz_settings, public.aghaaz_chains, public.aghaaz_leads from anon, authenticated;
grant select on public.aghaaz_active_chain_id, public.aghaaz_settings, public.aghaaz_chains to anon, authenticated;
grant insert on public.aghaaz_leads to anon;
grant select, insert, update, delete on public.aghaaz_active_chain_id, public.aghaaz_settings, public.aghaaz_chains, public.aghaaz_leads to authenticated;

-- Visitors can read the flow and the branding
drop policy if exists "flashcards read" on public.aghaaz_active_chain_id;
create policy "flashcards read" on public.aghaaz_active_chain_id for select to anon, authenticated using (true);
drop policy if exists "flashcards read" on public.aghaaz_settings;
create policy "flashcards read" on public.aghaaz_settings for select to anon, authenticated using (true);
drop policy if exists "flashcards read" on public.aghaaz_chains;
create policy "flashcards read" on public.aghaaz_chains for select to anon, authenticated using (true);

-- Visitors can send a lead, but never read, change or delete one
drop policy if exists "flashcards submit lead" on public.aghaaz_leads;
create policy "flashcards submit lead" on public.aghaaz_leads for insert to anon, authenticated
with check (
  length(id) <= 80
  and length(coalesce(name, '')) <= 200
  and length(coalesce(company, '')) <= 200
  and length(coalesce(email, '')) <= 320
  and length(coalesce(phone, '')) <= 50
  and length(coalesce(timestamp, '')) <= 50
  and length(coalesce(choices, '[]'::jsonb)::text) <= 20000
  and status = 'Finished'
);

-- Portal admins manage everything
drop policy if exists "flashcards admin" on public.aghaaz_active_chain_id;
create policy "flashcards admin" on public.aghaaz_active_chain_id for all to authenticated using ((select public.aghaaz_is_admin())) with check ((select public.aghaaz_is_admin()));
drop policy if exists "flashcards admin" on public.aghaaz_settings;
create policy "flashcards admin" on public.aghaaz_settings for all to authenticated using ((select public.aghaaz_is_admin())) with check ((select public.aghaaz_is_admin()));
drop policy if exists "flashcards admin" on public.aghaaz_chains;
create policy "flashcards admin" on public.aghaaz_chains for all to authenticated using ((select public.aghaaz_is_admin())) with check ((select public.aghaaz_is_admin()));
drop policy if exists "flashcards admin" on public.aghaaz_leads;
create policy "flashcards admin" on public.aghaaz_leads for all to authenticated using ((select public.aghaaz_is_admin())) with check ((select public.aghaaz_is_admin()));
