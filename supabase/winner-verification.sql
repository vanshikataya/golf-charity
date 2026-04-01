create extension if not exists pgcrypto;

create table if not exists public.winner_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  draw_id uuid not null references public.draws(id) on delete cascade,
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  match_tier smallint not null check (match_tier in (3, 4, 5)),
  prize_amount numeric(10, 2) not null default 0,
  proof_path text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  notes text,
  admin_notes text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (ticket_id)
);

alter table public.winner_claims enable row level security;

create policy "winner_claims_select_own_or_admin"
on public.winner_claims
for select
using (
  user_id = auth.uid()
  or exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
);

create policy "winner_claims_insert_own"
on public.winner_claims
for insert
with check (user_id = auth.uid());

create policy "winner_claims_update_admin"
on public.winner_claims
for update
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

insert into storage.buckets (id, name, public)
values ('winner-proofs', 'winner-proofs', false)
on conflict (id) do nothing;

create policy "winner_proofs_upload_own"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'winner-proofs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "winner_proofs_read_own_or_admin"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'winner-proofs'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (
      select 1
      from public.profiles
      where profiles.id = auth.uid()
        and profiles.role = 'admin'
    )
  )
);
