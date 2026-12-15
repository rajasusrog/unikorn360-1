-- Apply to the verified website database before enabling the inbox.
-- Use a dedicated admin allowlist. Provision entries via the database owner only.
create schema if not exists marketing_private;
create table marketing_private.inbox_admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table marketing_private.inbox_admins enable row level security;
revoke all on marketing_private.inbox_admins from public, anon, authenticated;
create function marketing_private.can_manage_inbox() returns boolean
language sql stable security definer set search_path = '' as $$
 select exists (select 1 from marketing_private.inbox_admins where user_id = (select auth.uid()));
$$;
revoke all on function marketing_private.can_manage_inbox() from public;
grant usage on schema marketing_private to authenticated;
grant execute on function marketing_private.can_manage_inbox() to authenticated;

create table public.marketing_enquiries (
 id uuid primary key default gen_random_uuid(),
 business text not null check(char_length(trim(business)) between 1 and 120),
 contact text not null default '' check(char_length(contact)<=160),
 brief text not null check(char_length(trim(brief)) between 1 and 4000),
 status text not null default 'New' check(status in ('New','Follow up','Quoted','Won','Closed')),
 follow_up date,
 quote integer check(quote between 0 and 999999999),
 created_at timestamptz not null default now()
);
alter table public.marketing_enquiries enable row level security;
revoke all on public.marketing_enquiries from public, anon, authenticated;
grant select, insert on public.marketing_enquiries to authenticated;
grant update (status, follow_up, quote) on public.marketing_enquiries to authenticated;
create policy marketing_read on public.marketing_enquiries for select to authenticated using ((select marketing_private.can_manage_inbox()));
create policy marketing_add on public.marketing_enquiries for insert to authenticated with check ((select marketing_private.can_manage_inbox()));
create policy marketing_update on public.marketing_enquiries for update to authenticated using ((select marketing_private.can_manage_inbox())) with check ((select marketing_private.can_manage_inbox()));
