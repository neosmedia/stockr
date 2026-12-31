-- Stockr feature flags, gems, weekly reload and league webhooks.
-- Run once in the Supabase SQL editor, AFTER schema.sql, challenge.sql and league-streak-boost.sql. Safe to run again.
-- Everything is server-side: the app only reads flags and calls the functions below. Clients can never write a balance, a flag or a gem count.

-- ============================================================
-- 1. Flags: global switches, with optional per-user overrides
-- ============================================================
create table if not exists public.feature_flags (
  key        text primary key,
  enabled    boolean not null default true,
  note       text,
  updated_at timestamptz not null default now());
alter table public.feature_flags enable row level security;
drop policy if exists flags_read on public.feature_flags;
create policy flags_read on public.feature_flags for select to anon, authenticated using (true);   -- flags are not secret; only the service role can change them

create table if not exists public.user_flags (
  user_id    uuid not null references auth.users(id) on delete cascade,
  key        text not null references public.feature_flags(key) on delete cascade,
  enabled    boolean not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key));
alter table public.user_flags enable row level security;
drop policy if exists uflags_read on public.user_flags;
create policy uflags_read on public.user_flags for select to authenticated using (user_id = auth.uid());

insert into public.feature_flags(key, enabled, note) values
  ('paper_money',    true,  'Paper trading on the $5,000 play-money account'),
  ('weekly_reload',  true,  'A new $5,000 each sprint week, claimed by hand. Needs paper_money'),
  ('leagues',        true,  'League badges, league cards and promotions'),
  ('streaks',        true,  'Daily streak counter, streak badges and the streak league boost'),
  ('league_webhooks',true,  'Send league, gem, streak and reload events to webhook endpoints'),
  ('real_funds',     false, 'Real-money trading and funding. Keep OFF until a brokerage partner is live')
on conflict (key) do nothing;
-- Gem counts are always shown, so there is no gems flag. New gems are still awarded only while paper money and leagues are on.
delete from public.feature_flags where key = 'gems';   -- removes it on databases that ran an earlier version of this file

-- Effective value of one flag for a person: their own override wins, then the global value, then off.
create or replace function public.flag_on(k text, u uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select enabled from public.user_flags where user_id = u and key = k),
                  (select enabled from public.feature_flags where key = k), false) $$;
grant execute on function public.flag_on(text, uuid) to anon, authenticated;

-- ============================================================
-- 2. Per-account state (all counts live on the profile; none can be edited by the client)
-- ============================================================
alter table public.profiles
  add column if not exists paper_money_on   boolean not null default true,    -- the person's own choice. Off = they trade with real funds only
  add column if not exists gems             int     not null default 0 check (gems >= 0),
  add column if not exists gem_league       int     not null default 0 check (gem_league between 0 and 5),   -- highest base league already paid out
  add column if not exists claimed_week     int     not null default 0,       -- last sprint week whose $5,000 was claimed
  add column if not exists real_funds_status text   not null default 'none' check (real_funds_status in ('none','waitlist','kyc','active'));
-- sim_cash, sim_realized, gems and the columns above are not in the profiles update grant, so users cannot edit them.

-- ============================================================
-- 3. Webhooks: an outbox of events, delivered by the `webhooks` edge function
-- ============================================================
create table if not exists public.webhook_endpoints (
  id         bigint generated always as identity primary key,
  url        text not null check (url ~ '^https://'),
  secret     text not null,                       -- signs every delivery (HMAC SHA-256). Generate with: select encode(gen_random_bytes(32),'hex')
  events     text[] not null default '{}',        -- empty = all events
  enabled    boolean not null default true,
  note       text,
  created_at timestamptz not null default now());
alter table public.webhook_endpoints enable row level security;   -- no policies: service role only

create table if not exists public.webhook_outbox (
  id              bigint generated always as identity primary key,
  endpoint_id     bigint not null references public.webhook_endpoints(id) on delete cascade,
  event           text not null,
  user_id         uuid references auth.users(id) on delete set null,
  payload         jsonb not null,
  status          text not null default 'pending' check (status in ('pending','sent','failed')),
  attempts        int  not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_error      text,
  created_at      timestamptz not null default now(),
  sent_at         timestamptz);
create index if not exists webhook_outbox_due on public.webhook_outbox (next_attempt_at) where status = 'pending';
alter table public.webhook_outbox enable row level security;      -- no policies: service role only

-- Events: league.promoted, gems.awarded, streak.milestone, reload.claimed, paper_money.changed. Payloads hold ids and counts, never keys or balances beyond what the event names.
create or replace function public.emit_event(kind text, uid uuid, body jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.flag_on('league_webhooks', uid) then return; end if;
  insert into public.webhook_outbox(endpoint_id, event, user_id, payload)
  select e.id, kind, uid, jsonb_build_object('event', kind, 'at', now(), 'user_id', uid,
           'sid', (select sid from public.profiles where id = uid), 'data', body)
  from public.webhook_endpoints e where e.enabled and (cardinality(e.events) = 0 or kind = any(e.events));
end $$;
revoke all on function public.emit_event(text, uuid, jsonb) from public, anon, authenticated;

-- The delivery function leases a batch: it pushes next_attempt_at forward so two runs never send the same row.
drop function if exists public.claim_outbox(int);
create or replace function public.claim_outbox(n int default 25)
returns table (id bigint, url text, secret text, event text, payload jsonb, attempts int)
language sql security definer set search_path = public as $$
  with due as (select o.id from public.webhook_outbox o where o.status = 'pending' and o.next_attempt_at <= now()
               order by o.id limit n for update skip locked),
       upd as (update public.webhook_outbox o set next_attempt_at = now() + interval '5 minutes', attempts = o.attempts + 1
               from due where o.id = due.id returning o.*)
  select upd.id, e.url, e.secret, upd.event, upd.payload, upd.attempts from upd join public.webhook_endpoints e on e.id = upd.endpoint_id $$;
revoke all on function public.claim_outbox(int) from public, anon, authenticated;   -- service role only

-- ============================================================
-- 4. What the app calls
-- ============================================================
-- All flags plus the person's own state, in one call.
create or replace function public.my_flags() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'flags', (select coalesce(jsonb_object_agg(f.key, public.flag_on(f.key)), '{}'::jsonb) from public.feature_flags f),
    'me', (select jsonb_build_object('paper_money_on', p.paper_money_on, 'gems', p.gems, 'gem_league', p.gem_league,
                                     'claimed_week', p.claimed_week, 'real_funds_status', p.real_funds_status,
                                     'streak', p.streak, 'best_streak', p.best_streak)
           from public.profiles p where p.id = auth.uid())) $$;
grant execute on function public.my_flags() to anon, authenticated;

create table if not exists public.gem_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  delta int not null, reason text not null, league int, created_at timestamptz not null default now());
alter table public.gem_ledger enable row level security;
drop policy if exists gl_read on public.gem_ledger;
create policy gl_read on public.gem_ledger for select to authenticated using (user_id = auth.uid());

create table if not exists public.reload_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  week int not null, cash_before numeric(14,2) not null, positions_cleared int not null, created_at timestamptz not null default now(),
  unique (user_id, week));                           -- one claim per person per week
alter table public.reload_ledger enable row level security;
drop policy if exists rl_read on public.reload_ledger;
create policy rl_read on public.reload_ledger for select to authenticated using (user_id = auth.uid());

-- Gems: 10 per league level-up, paid once per league. Based on the BASE league (return only), so a streak boost never pays gems.
-- Safe to call as often as you like (the app calls it after each sale). Returns what was awarded.
create or replace function public.award_league_gems() returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p public.profiles; v_base int; v_add int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if not (public.flag_on('paper_money') and public.flag_on('leagues')) then return json_build_object('awarded', 0, 'off', true); end if;
  select * into p from public.profiles where id = uid for update;          -- lock the row so two calls cannot both pay
  if not p.paper_money_on then return json_build_object('awarded', 0, 'off', true); end if;
  v_base := case when p.sim_realized/50 >= 151 then 5 when p.sim_realized/50 >= 101 then 4 when p.sim_realized/50 >= 51 then 3
                 when p.sim_realized/50 >= 26 then 2 when p.sim_realized/50 >= 3 then 1 else 0 end;   -- same bands as sim_league()
  if v_base <= p.gem_league then return json_build_object('awarded', 0, 'gems', p.gems); end if;
  v_add := (v_base - p.gem_league) * 10;                                      -- 10 gems per level, even if several were skipped at once
  update public.profiles set gems = gems + v_add, gem_league = v_base where id = uid;
  insert into public.gem_ledger(user_id, delta, reason, league) values (uid, v_add, 'league_level_up', v_base);
  perform public.emit_event('league.promoted', uid, jsonb_build_object('league', (array['green','bronze','silver','gold','iridium','diamond'])[v_base+1], 'level', v_base));
  perform public.emit_event('gems.awarded', uid, jsonb_build_object('gems', v_add, 'total', p.gems + v_add, 'reason', 'league_level_up'));
  return json_build_object('awarded', v_add, 'gems', p.gems + v_add, 'league', v_base);
end $$;
revoke all on function public.award_league_gems() from public, anon;
grant execute on function public.award_league_gems() to authenticated;

-- Weekly reload. Sprint week 1 starts 2027-01-01 00:00 Vancouver time (see challenge.sql). The claim loads a NEW $5,000.
-- The old balance does not carry over: cash goes back to $5,000 and open positions are cleared. League, gems and trade history stay.
create or replace function public.current_sprint_week() returns int
language sql stable as $$
  select case when now() < public.challenge_week_start(1) then 0
              else 1 + floor(extract(epoch from (now() - public.challenge_week_start(1))) / 604800)::int end $$;
grant execute on function public.current_sprint_week() to anon, authenticated;

create or replace function public.claim_weekly_reload() returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p public.profiles; wk int := public.current_sprint_week(); v_cleared int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if not (public.flag_on('paper_money') and public.flag_on('weekly_reload')) then raise exception 'weekly reload is off'; end if;
  select * into p from public.profiles where id = uid for update;
  if not p.paper_money_on then raise exception 'paper money is off for this account'; end if;
  if wk < 1 or wk <= p.claimed_week then raise exception 'nothing to claim yet'; end if;
  select count(*) into v_cleared from public.sim_positions where user_id = uid;
  delete from public.sim_positions where user_id = uid;
  update public.profiles set sim_cash = 5000, claimed_week = wk where id = uid;
  insert into public.reload_ledger(user_id, week, cash_before, positions_cleared) values (uid, wk, p.sim_cash, v_cleared);
  perform public.emit_event('reload.claimed', uid, jsonb_build_object('week', wk, 'cash', 5000, 'positions_cleared', v_cleared));
  return json_build_object('week', wk, 'cash', 5000, 'positions_cleared', v_cleared);
end $$;
revoke all on function public.claim_weekly_reload() from public, anon;
grant execute on function public.claim_weekly_reload() to authenticated;

-- Turn paper money off (to use real funds) or back on. Turning it OFF needs real funds to be live for this person.
create or replace function public.set_paper_money(p_on boolean) returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); st text;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select real_funds_status into st from public.profiles where id = uid for update;
  if p_on then
    if not public.flag_on('paper_money') then raise exception 'paper money is turned off for everyone'; end if;
  else
    if not public.flag_on('real_funds') or st <> 'active' then raise exception 'real funds are not available on this account yet'; end if;
  end if;
  update public.profiles set paper_money_on = p_on where id = uid;
  perform public.emit_event('paper_money.changed', uid, jsonb_build_object('paper_money_on', p_on));
  return json_build_object('paper_money_on', p_on);
end $$;
revoke all on function public.set_paper_money(boolean) from public, anon;
grant execute on function public.set_paper_money(boolean) to authenticated;

-- Join the real-funds waitlist (the real_funds flag can stay off while people queue).
create or replace function public.join_real_funds_waitlist() returns text
language sql security definer set search_path = public as $$
  update public.profiles set real_funds_status = 'waitlist' where id = auth.uid() and real_funds_status = 'none' returning real_funds_status $$;
revoke all on function public.join_real_funds_waitlist() from public, anon;
grant execute on function public.join_real_funds_waitlist() to authenticated;

-- ============================================================
-- 5. Existing trade function: refuse paper trades when paper money is off (globally or for this person)
-- ============================================================
create or replace function public.paper_allowed(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.flag_on('paper_money', uid) and coalesce((select paper_money_on from public.profiles where id = uid), true) $$;
revoke all on function public.paper_allowed(uuid) from public, anon;
grant execute on function public.paper_allowed(uuid) to authenticated;
-- In schema.sql, sim_trade() starts with:   if uid is null then raise exception 'not signed in'; end if;
-- Add right after that line (one-time edit, then re-run schema.sql's function):
--     if not public.paper_allowed(uid) then raise exception 'paper money is off'; end if;
-- Streak milestones: in touch_streak(), after the streak is updated, add (7, 30 day milestones):
--     if new_streak in (7, 30) then perform public.emit_event('streak.milestone', uid, jsonb_build_object('days', new_streak)); end if;
-- The streak counter itself is hidden by the app when flag 'streaks' is off; its data is kept.

-- ============================================================
-- 6. Operator cheat sheet (run as the project owner in the SQL editor)
-- ============================================================
--   update public.feature_flags set enabled = false, updated_at = now() where key = 'paper_money';     -- turn paper money off for everyone
--   insert into public.user_flags(user_id, key, enabled) values ('<uuid>', 'streaks', false) on conflict (user_id,key) do update set enabled = false;   -- one person
--   insert into public.webhook_endpoints(url, secret, events) values ('https://example.com/hooks/stockr', encode(gen_random_bytes(32),'hex'), '{league.promoted,gems.awarded}');
--   select event, status, attempts, last_error from public.webhook_outbox order by id desc limit 20;      -- delivery log
