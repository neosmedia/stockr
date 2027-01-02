-- Weeks and seasons on UTC. Run after challenge.sql and social.sql. Safe to re-run.
-- A week runs Friday 00:00 UTC to Thursday 23:59 UTC. Week 1 opens 2027-01-01. A season is a calendar quarter in UTC (Season 1 = Q1 2027).

create or replace function public.challenge_week_start(wk int) returns timestamptz
language sql immutable as $$ select timestamptz '2027-01-01 00:00 UTC' + ((wk-1)*7)*interval '1 day' $$;

create or replace function public.season_start(n int) returns timestamptz
language sql immutable as $$ select make_timestamptz(2027 + (n-1)/4, ((n-1)%4)*3 + 1, 1, 0, 0, 0, 'UTC') $$;

-- Season standings for people: each week restarts from $5,000, so the season score is total realized profit as a percent of $5,000.
drop function if exists public.season_standings(int);
create or replace function public.season_standings(n int) returns table(handle text, ret numeric, trades int)
language sql security definer set search_path=public as $$
  select p.handle, round(coalesce(sum(f.pl),0)/5000*100,2), count(f.*)::int
  from public.challenge_members m join public.profiles p on p.id=m.user_id
  left join public.sim_fills f on f.user_id=m.user_id and f.created_at>=public.season_start(n) and f.created_at<public.season_start(n+1)
  where m.challenge=1 and coalesce(p.pub,true) group by p.handle order by 2 desc limit 100 $$;
grant execute on function public.season_standings(int) to anon, authenticated;

-- The weekly board also hides private profiles.
drop function if exists public.challenge_standings(int);
create or replace function public.challenge_standings(wk int) returns table(handle text, ret numeric, trades int)
language sql security definer set search_path=public as $$
  select p.handle, round(coalesce(sum(f.pl),0)/5000*100,2), count(f.*)::int
  from public.challenge_members m join public.profiles p on p.id=m.user_id
  left join public.sim_fills f on f.user_id=m.user_id and f.created_at>=public.challenge_week_start(wk) and f.created_at<public.challenge_week_start(wk)+interval '7 days'
  where m.challenge=1 and coalesce(p.pub,true) group by p.handle order by 2 desc limit 100 $$;
grant execute on function public.challenge_standings(int) to anon, authenticated;
