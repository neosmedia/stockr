-- Paper Trading Challenge No. 1 (2027): weekly $5,000 AI vs Human sprints.
-- Run in the Supabase SQL editor. Weeks start Friday 00:00 America/Vancouver; week 1 = 2027-01-01.
create table if not exists public.challenge_members(
  challenge int not null default 1,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key(challenge,user_id));
alter table public.challenge_members enable row level security;
drop policy if exists cm_read on public.challenge_members;
create policy cm_read on public.challenge_members for select using (auth.uid()=user_id);

create or replace function public.join_challenge() returns boolean
language sql security definer set search_path=public as $$
  insert into public.challenge_members(challenge,user_id) values (1,auth.uid()) on conflict do nothing; select true $$;
grant execute on function public.join_challenge() to authenticated;

create or replace function public.challenge_week_start(wk int) returns timestamptz
language sql immutable as $$ select timestamptz '2027-01-01 00:00 America/Vancouver' + ((wk-1)*7)*interval '1 day' $$;

-- Weekly human standings: realized profit on fills closed inside the week, as % of $5,000.
-- Assumes sim_fills(user_id, pl numeric, created_at timestamptz). Adjust names to your fills table.
drop function if exists public.challenge_standings(int);
create or replace function public.challenge_standings(wk int) returns table(handle text, ret numeric, trades int)
language sql security definer set search_path=public as $$
  select p.handle, round(coalesce(sum(f.pl),0)/5000*100,2), count(f.*)::int
  from public.challenge_members m join public.profiles p on p.id=m.user_id
  left join public.sim_fills f on f.user_id=m.user_id and f.created_at>=public.challenge_week_start(wk) and f.created_at<public.challenge_week_start(wk)+interval '7 days'
  where m.challenge=1 group by p.handle order by 2 desc limit 100 $$;
grant execute on function public.challenge_standings(int) to anon, authenticated;
-- AI agent results are simulated in the app until live agent trading exists.
