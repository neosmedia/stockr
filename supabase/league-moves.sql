-- Promotions AND demotions. Run once in the Supabase SQL editor, after feature-flags.sql. Safe to re-run.
-- Your league always follows your realized return (sim_league / leaderboard), so it moves up and down on its own.
-- This adds a record of every move and the events your webhooks can listen for.
-- Gems are unchanged: 10 per level, paid once per level (gem_league keeps the highest level reached). A demotion never takes gems back.

alter table public.profiles add column if not exists cur_league int not null default 0;

create table if not exists public.league_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  from_level int not null, to_level int not null,
  direction text not null check (direction in ('up','down')),
  ret numeric(8,2), created_at timestamptz not null default now());
alter table public.league_events enable row level security;
drop policy if exists le_read on public.league_events;
create policy le_read on public.league_events for select to authenticated using (user_id = auth.uid());

-- The app calls this after each sale. It compares your current base league (return only) with the last one recorded.
-- Moving up for the first time is paid by award_league_gems(); this records every move and emits league.demoted (and league.promoted for a climb back that pays no gems).
create or replace function public.sync_league() returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p public.profiles; v int; r numeric; names text[] := array['green','bronze','silver','gold','platinum','diamond'];
begin
  if uid is null then raise exception 'not signed in'; end if;
  if not public.flag_on('leagues') then return json_build_object('moved', false, 'off', true); end if;
  select * into p from public.profiles where id = uid for update;
  r := p.sim_realized / 50;
  v := case when r >= 61 then 5 when r >= 41 then 4 when r >= 26 then 3 when r >= 11 then 2 when r >= 2 then 1 else 0 end;   -- same bands as sim_league()
  if v = p.cur_league then return json_build_object('moved', false, 'league', v); end if;
  insert into public.league_events(user_id, from_level, to_level, direction, ret)
    values (uid, p.cur_league, v, case when v > p.cur_league then 'up' else 'down' end, round(r, 2));
  update public.profiles set cur_league = v where id = uid;
  if v < p.cur_league then
    perform public.emit_event('league.demoted', uid, jsonb_build_object('from', names[p.cur_league+1], 'league', names[v+1], 'level', v));
  elsif v <= p.gem_league then
    perform public.emit_event('league.promoted', uid, jsonb_build_object('league', names[v+1], 'level', v, 'gems_paid', false));
  end if;
  return json_build_object('moved', true, 'direction', case when v > p.cur_league then 'up' else 'down' end, 'from', p.cur_league, 'league', v);
end $$;
revoke all on function public.sync_league() from public, anon;
grant execute on function public.sync_league() to authenticated;
