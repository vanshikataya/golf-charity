alter table public.draws enable row level security;
alter table public.tickets enable row level security;

drop policy if exists "draws_select_authenticated" on public.draws;
create policy "draws_select_authenticated"
on public.draws
for select
to authenticated
using (true);

drop policy if exists "draws_admin_insert" on public.draws;
create policy "draws_admin_insert"
on public.draws
for insert
to authenticated
with check (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
);

drop policy if exists "draws_admin_update" on public.draws;
create policy "draws_admin_update"
on public.draws
for update
to authenticated
using (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
)
with check (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
);

drop policy if exists "tickets_select_own_or_admin" on public.tickets;
create policy "tickets_select_own_or_admin"
on public.tickets
for select
to authenticated
using (
  user_id = auth.uid()
  or exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
);

drop policy if exists "tickets_admin_insert" on public.tickets;
create policy "tickets_admin_insert"
on public.tickets
for insert
to authenticated
with check (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
);
