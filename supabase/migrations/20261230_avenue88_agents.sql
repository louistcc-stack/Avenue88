-- Avenue 88 agents backend (applied to Supabase project atrzoroghjelsdcpsmos on 30 Dec 2026).
-- Agents' WhatsApp numbers live only in public.agents, readable by the admin and the "wa" service.
create table public.agents (id text primary key check (id ~ '^[a-z0-9-]{2,20}$'), name text not null, cea text, whatsapp text,
  active boolean not null default true, updated_at timestamptz not null default now());
create table public.admins (user_id uuid primary key references auth.users(id) on delete cascade, email text, created_at timestamptz not null default now());
create table public.lead_clicks (id bigint generated always as identity primary key, at timestamptz not null default now(), agent text, agent_name text,
  sent_to_team boolean, project text, unit text, button text, page text);
create index lead_clicks_at_idx on public.lead_clicks (at desc);
create index lead_clicks_dedupe_idx on public.lead_clicks (agent, project, unit, button, at);
alter table public.agents enable row level security;
alter table public.admins enable row level security;
alter table public.lead_clicks enable row level security;
create or replace function public.am_i_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid())); $$;
revoke execute on function public.am_i_admin() from anon, public;
grant execute on function public.am_i_admin() to authenticated;
create policy "admins read agents" on public.agents for select to authenticated using ((select public.am_i_admin()));
create policy "admins add agents" on public.agents for insert to authenticated with check ((select public.am_i_admin()));
create policy "admins change agents" on public.agents for update to authenticated using ((select public.am_i_admin())) with check ((select public.am_i_admin()));
create policy "admins remove agents" on public.agents for delete to authenticated using ((select public.am_i_admin()));
create policy "admins read leads" on public.lead_clicks for select to authenticated using ((select public.am_i_admin()));
create policy "admins see admins" on public.admins for select to authenticated using ((select public.am_i_admin()));
create or replace function public.touch_agent() returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at := now(); return new; end $$;
create trigger agents_touch before update on public.agents for each row execute function public.touch_agent();
-- the first account ever created becomes the only admin; later sign-ups get no access
create or replace function public.first_user_is_admin() returns trigger language plpgsql security definer set search_path = '' as $$
begin if not exists (select 1 from public.admins) then insert into public.admins (user_id, email) values (new.id, new.email); end if; return new; end $$;
revoke execute on function public.first_user_is_admin() from anon, authenticated, public;
create trigger on_auth_user_created_first_admin after insert on auth.users for each row execute function public.first_user_is_admin();
grant select, insert, update, delete on public.agents to authenticated;
grant select on public.lead_clicks, public.admins to authenticated;
revoke all on public.agents, public.lead_clicks, public.admins from anon;
grant select, insert, update, delete on public.agents, public.lead_clicks, public.admins to service_role;
grant usage on all sequences in schema public to service_role;
-- Agent rows (names, CEA numbers, WhatsApp) are entered in the admin page, not stored in this repository.
