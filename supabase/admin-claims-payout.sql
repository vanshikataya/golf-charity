alter table public.winner_claims
add column if not exists payout_status text not null default 'unpaid';

alter table public.winner_claims
drop constraint if exists winner_claims_payout_status_check;

alter table public.winner_claims
add constraint winner_claims_payout_status_check
check (payout_status in ('unpaid', 'paid'));

alter table public.winner_claims
add column if not exists payout_reference text;

alter table public.winner_claims
add column if not exists payout_at timestamptz;
