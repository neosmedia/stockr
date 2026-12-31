-- Play money goes from $1,000 to $5,000. Run once in the Supabase SQL editor (safe to re-run for the default and view).
alter table public.profiles alter column sim_cash set default 5000;

-- Top up accounts that were opened with $1,000 (run this line ONCE only).
update public.profiles set sim_cash = sim_cash + 4000 where sim_cash is not null;

-- Returns are now a percent of $5,000, so sim_realized / 50.
create or replace view public.leaderboard as
  select handle, name, hue, round(sim_realized / 50, 2) as ret_pct,
         public.sim_league_boosted(sim_realized / 50, streak, last_active) as league,
         public.sim_league(sim_realized / 50) as base_league
  from public.profiles where pub and handle is not null order by sim_realized desc limit 100;
