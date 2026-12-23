create table if not exists public.intro_email_sends (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  to_email text not null,
  sent_by uuid,
  created_at timestamptz not null default now()
);

create index if not exists intro_email_sends_created_at_idx on public.intro_email_sends (created_at desc);

alter table public.intro_email_sends enable row level security;

grant select, insert on public.intro_email_sends to authenticated;
grant all on public.intro_email_sends to service_role;

drop policy if exists intro_email_sends_staff_read on public.intro_email_sends;
drop policy if exists intro_email_sends_staff_insert on public.intro_email_sends;

create policy intro_email_sends_staff_read
on public.intro_email_sends
for select
to authenticated
using (true);

create policy intro_email_sends_staff_insert
on public.intro_email_sends
for insert
to authenticated
with check (true);
