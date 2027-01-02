-- Market interest: which not-yet-live companies people ask to be told about ("Notify me" on the Markets page).
-- Run once in the Supabase SQL editor. Safe to re-run. Anyone signed in can add or remove their own rows; nobody can read other people's.
-- To see demand: select symbol, count(*) from public.market_interest group by symbol order by 2 desc;

create table if not exists public.market_interest (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  symbol text not null check (length(symbol) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (user_id, symbol)
);

alter table public.market_interest enable row level security;
revoke all on public.market_interest from anon, authenticated;
grant select, insert, delete on public.market_interest to authenticated;

drop policy if exists "market_interest select own" on public.market_interest;
create policy "market_interest select own" on public.market_interest for select to authenticated using (user_id = auth.uid());
drop policy if exists "market_interest insert own" on public.market_interest;
create policy "market_interest insert own" on public.market_interest for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "market_interest delete own" on public.market_interest;
create policy "market_interest delete own" on public.market_interest for delete to authenticated using (user_id = auth.uid());
