alter table public.profiles
add column if not exists charity_contribution_percent integer not null default 10;

alter table public.profiles
drop constraint if exists profiles_charity_contribution_percent_check;

alter table public.profiles
add constraint profiles_charity_contribution_percent_check
check (charity_contribution_percent >= 10 and charity_contribution_percent <= 100);
