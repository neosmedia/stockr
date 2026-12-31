-- Run once in the Supabase SQL editor on an existing project. Adds the streak boost to leagues: 7 day streak = +1 league, 30 day streak = +2.
-- Streak boost: a current streak of 7 days lifts a trader 1 league, 30 days lifts them 2 leagues (never above Diamond). A streak only counts while it is alive (last open today or yesterday, UTC).
create or replace function public.sim_league_boosted(ret numeric, streak int, last_active date) returns text language sql stable as $$
  with t as (
    select (case when ret >= 151 then 5 when ret >= 101 then 4 when ret >= 51 then 3 when ret >= 26 then 2 when ret >= 3 then 1 else 0 end) as base,
           (case when last_active >= (now() at time zone 'utc')::date - 1 then (case when streak >= 30 then 2 when streak >= 7 then 1 else 0 end) else 0 end) as bonus)
  select (array['green','bronze','silver','gold','iridium','diamond'])[least(5, base + bonus) + 1] from t $$;
create or replace view public.leaderboard as
  select handle, name, hue, round(sim_realized / 10, 2) as ret_pct,
         public.sim_league_boosted(sim_realized / 10, streak, last_active) as league,
         public.sim_league(sim_realized / 10) as base_league
  from public.profiles where pub and handle is not null order by sim_realized desc limit 100;
grant select on public.leaderboard to authenticated;
