-- Stocker MVP schema for Supabase. Paste into SQL Editor and run once.
-- Safe to re-run: every statement is idempotent.

create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  sid        text not null unique check (sid ~ '^[0-9]{6,}$'),            -- Stocker ID: 000001, 000002 ... 999999, then 1000000 and up. Assigned once, in sign-up order
  handle     text check (handle ~ '^[a-z0-9_]{3,20}$'
                    and lower(handle) not in ('admin','stockr','stocker','support','root','official','staff','help')),
  name       text check (char_length(name) <= 40),
  bio        text check (char_length(bio) <= 140),
  avatar_url text,
  hue        int  not null default 2 check (hue between 0 and 11),        -- avatar colour index
  pub        boolean not null default true,                                -- public profile on the leaderboard
  markets    text[] not null default '{}',
  level      text check (level in ('Beginner','Intermediate','Pro')),
  goal       text check (goal in ('Grow','Income','Trade actively')),
  workflows  text[] not null default '{}',
  onboarded  boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- If a profiles table already existed (for example from a starter template or an earlier partial run), the create above is skipped.
-- These lines add whatever is missing so the rest of the script still works.
alter table public.profiles
  add column if not exists sid text,
  add column if not exists handle text,
  add column if not exists name text,
  add column if not exists bio text,
  add column if not exists avatar_url text,
  add column if not exists hue int not null default 2,
  add column if not exists pub boolean not null default true,
  add column if not exists markets text[] not null default '{}',
  add column if not exists level text,
  add column if not exists goal text,
  add column if not exists workflows text[] not null default '{}',
  add column if not exists onboarded boolean not null default false,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

-- Usernames are unique ignoring case.
create unique index if not exists profiles_handle_key on public.profiles (lower(handle)) where handle is not null;

-- Stocker IDs count up in sign-up order: 000001, 000002 ... 999999, then 7 digits (1000000), 8 digits and so on.
-- A sequence hands out each number once, even when two people sign up at the same moment. A number can be skipped if a sign-up fails, but never repeated.
create sequence if not exists public.sid_seq minvalue 1 start 1;
create or replace function public.gen_sid() returns text
language plpgsql as $$
declare n bigint;
begin
  n := nextval('public.sid_seq');
  return case when n < 1000000 then lpad(n::text, 6, '0') else n::text end;   -- lpad would cut a 7-digit number, so only pad below one million
end $$;
revoke all on function public.gen_sid() from public, anon, authenticated;     -- only the sign-up trigger may take a number

-- Every new auth user (email code or Google) gets a profile row with a Stocker ID.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, sid, name)
  values (new.id, public.gen_sid(), nullif(left(coalesce(new.raw_user_meta_data->>'full_name',''), 40), ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Username availability check that also sees private profiles (callable only when signed in).
create or replace function public.handle_available(h text) returns boolean
language sql stable security definer set search_path = public as $$
  select h ~ '^[a-z0-9_]{3,20}$'
     and lower(h) not in ('admin','stockr','stocker','support','root','official','staff','help')
     and not exists (
       select 1 from public.profiles
       where lower(handle) = lower(h) and id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid));
$$;
revoke all on function public.handle_available(text) from public, anon;
grant execute on function public.handle_available(text) to authenticated;

-- Profile extras: optional socials (set by the user) and rewards (set only by the server).
alter table public.profiles
  add column if not exists linkedin    text check (linkedin ~* '^https://([a-z0-9-]+\.)?linkedin\.com/[A-Za-z0-9_%./?=&-]{1,200}$'),
  add column if not exists x_handle    text check (x_handle ~ '^[A-Za-z0-9_]{1,15}$'),
  add column if not exists telegram    text check (telegram ~ '^[A-Za-z0-9_]{5,32}$'),
  add column if not exists discord     text check (discord ~ '^[a-z0-9_.]{2,32}$'),
  add column if not exists streak      int  not null default 0 check (streak >= 0),
  add column if not exists best_streak int  not null default 0 check (best_streak >= 0),
  add column if not exists last_active date,
  add column if not exists points      int  not null default 0 check (points >= 0);

-- Public profile address, kept in step with the username automatically (a generated column nobody can edit). Join it to your site address: https://stockerup.com + profile_path.
alter table public.profiles add column if not exists profile_path text generated always as (case when handle is null then null else '/u/' || lower(handle) end) stored;

-- Public profile card for the /u/username page. Visitors who are not signed in can call this; it returns only the fields a person chose to make public (nothing when their profile is private).
drop function if exists public.public_profile(text);
create or replace function public.public_profile(h text)
returns table (handle text, name text, sid text, bio text, hue int, streak int, best_streak int, avatar_url text)
language sql stable security definer set search_path = public as $$
  select p.handle, p.name, p.sid, p.bio, p.hue, p.streak, p.best_streak, nullif(p.avatar_url,'')
  from public.profiles p where lower(p.handle) = lower(h) and p.pub and p.handle is not null limit 1
$$;
revoke all on function public.public_profile(text) from public;
grant execute on function public.public_profile(text) to anon, authenticated;

-- Referrals. Every profile gets a short code (for example k7m2xq) used in links like https://stockerup.com/r/k7m2xq.
-- The app stores the code when someone opens the link, and records one referral after they sign up. Nobody can refer themselves, and each new account counts once.
create or replace function public.gen_ref_code() returns text
language plpgsql volatile as $$
declare chars text := 'abcdefghjkmnpqrstuvwxyz23456789'; c text; i int;
begin
  loop
    c := '';
    for i in 1..6 loop c := c || substr(chars, 1 + floor(random() * length(chars))::int, 1); end loop;
    exit when not exists (select 1 from public.profiles where referral_code = c);
  end loop;
  return c;
end $$;
revoke all on function public.gen_ref_code() from public, anon, authenticated;
alter table public.profiles add column if not exists referral_code text unique;
update public.profiles set referral_code = public.gen_ref_code() where referral_code is null;
alter table public.profiles alter column referral_code set default public.gen_ref_code();

alter table public.profiles add column if not exists premium_until timestamptz;
alter table public.profiles add column if not exists copy_credits int not null default 0 check (copy_credits >= 0);

create table if not exists public.referrals (
  id          bigint generated always as identity primary key,
  referrer_id uuid not null references auth.users(id) on delete cascade,
  referred_id uuid not null unique references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  check (referrer_id <> referred_id)
);
alter table public.referrals enable row level security;
drop policy if exists "referrer reads own" on public.referrals;
create policy "referrer reads own" on public.referrals for select to authenticated using (referrer_id = (select auth.uid()));
revoke all on public.referrals from anon, authenticated;
grant select on public.referrals to authenticated;

-- Record a referral for the signed-in person. Works once per account, only for accounts created in the last 3 days, never for your own code.
-- Each successful referral rewards the referrer with 1 day of Premium (premium_until moves forward a day) and 1 copy trade credit.
create or replace function public.claim_referral(code text) returns boolean
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); ref uuid; made timestamptz; added int;
begin
  if me is null then return false; end if;
  select created_at into made from public.profiles where id = me;
  if made is null or made < now() - interval '3 days' then return false; end if;
  select id into ref from public.profiles where referral_code = lower(code);
  if ref is null or ref = me then return false; end if;
  insert into public.referrals (referrer_id, referred_id) values (ref, me) on conflict (referred_id) do nothing;
  get diagnostics added = row_count;
  if added = 1 then
    update public.profiles set premium_until = greatest(coalesce(premium_until, now()), now()) + interval '1 day', copy_credits = copy_credits + 1 where id = ref;
  end if;
  return true;
end $$;
revoke all on function public.claim_referral(text) from public, anon;
grant execute on function public.claim_referral(text) to authenticated;

-- Spend one copy trade credit (the app calls this when a free member copies a trader or a trade). Returns false when there are none left.
create or replace function public.use_copy_credit() returns boolean
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.profiles set copy_credits = copy_credits - 1 where id = auth.uid() and copy_credits > 0;
  get diagnostics n = row_count;
  return n = 1;
end $$;
revoke all on function public.use_copy_credit() from public, anon;
grant execute on function public.use_copy_credit() to authenticated;

-- The people who joined with my link, newest first (username and name only).
drop function if exists public.my_referrals();
create or replace function public.my_referrals() returns table (handle text, name text, joined_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.handle, p.name, r.created_at from public.referrals r join public.profiles p on p.id = r.referred_id
  where r.referrer_id = auth.uid() order by r.created_at desc limit 200
$$;
revoke all on function public.my_referrals() from public, anon;
grant execute on function public.my_referrals() to authenticated;

-- Daily streak: the app calls this once each time it opens (and when onboarding finishes).
-- Same day = no change. The next day = +1. A missed day starts again at 1 (today's login is day 1 of the new streak). best_streak keeps the record.
-- local_day is the person's own calendar date, so the streak follows their midnight. It is accepted only within one day of UTC (no cheating with far dates)
-- and never moves backwards, so opening the app twice in a day, or changing the clock, cannot add days.
drop function if exists public.touch_streak();
create or replace function public.touch_streak(local_day date default null) returns table (streak int, best_streak int)
language plpgsql security definer set search_path = public as $$
declare u date := (now() at time zone 'utc')::date; t date; r public.profiles;
begin
  t := case when local_day is not null and abs(local_day - u) <= 1 then local_day else u end;
  select * into r from public.profiles where id = auth.uid() for update;
  if not found then return; end if;
  if r.last_active is null or t > r.last_active then
    r.streak := case when r.last_active = t - 1 then r.streak + 1 else 1 end;
    update public.profiles p set streak = r.streak, best_streak = greatest(p.best_streak, r.streak), last_active = t where p.id = r.id;
  end if;
  return query select p.streak, p.best_streak from public.profiles p where p.id = r.id;
end $$;
revoke all on function public.touch_streak(date) from public, anon;
grant execute on function public.touch_streak(date) to authenticated;

-- Row level security: signed-in users read public profiles and their own; they edit only their own row.
alter table public.profiles enable row level security;
drop policy if exists "read public or own" on public.profiles;
create policy "read public or own" on public.profiles for select to authenticated
  using (pub or id = (select auth.uid()));
drop policy if exists "update own" on public.profiles;
create policy "update own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Column level grants: people can never change their Stocker ID, id or timestamps.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
-- streak, best_streak, last_active and points are not listed: only the server can change them.
grant update (handle, name, bio, avatar_url, hue, pub, markets, level, goal, workflows, onboarded, linkedin, x_handle, telegram, discord) on public.profiles to authenticated;

-- Advertising requests from the footer form. Signed-in users can send one; only you (service role / dashboard) can read them.
create table if not exists public.ad_requests (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  company      text not null check (char_length(company) between 1 and 80),
  symbol       text not null check (symbol ~ '^[A-Z0-9.\-]{1,8}$'),
  price        numeric check (price > 0),
  target_price numeric check (target_price > 0),
  website      text not null check (website ~* '^https://[^ ]+\.[^ ]+$' and char_length(website) <= 200),
  linkedin     text check (linkedin ~* '^https://([a-z0-9-]+\.)?linkedin\.com/[A-Za-z0-9_%./?=&-]{1,200}$'),
  x_handle     text check (x_handle ~ '^[A-Za-z0-9_]{1,15}$'),
  telegram     text check (telegram ~ '^[A-Za-z0-9_]{5,32}$'),
  discord      text check (discord ~ '^[a-z0-9_.]{2,32}$'),
  email        text not null check (email ~ '^[^ @]+@[^ @]+\.[^ @]+$' and char_length(email) <= 120),
  package      text not null check (package in ('featured','promoted','sponsored')),
  pitch        text check (char_length(pitch) <= 200),
  status       text not null default 'new' check (status in ('new','approved','rejected')),
  created_at   timestamptz not null default now()
);
alter table public.ad_requests enable row level security;
drop policy if exists "insert own ad request" on public.ad_requests;
create policy "insert own ad request" on public.ad_requests for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'new');
revoke all on public.ad_requests from anon, authenticated;
grant insert (user_id, company, symbol, price, target_price, website, linkedin, x_handle, telegram, discord, email, package, pitch) on public.ad_requests to authenticated;

-- ============================================================
-- Simulated money account ($5,000 play money) and leagues
-- League = realized return on the sim account:
--   Green <2% | Bronze 2-10 | Silver 11-25 | Gold 26-40 | Platinum 41-60 | Diamond 61+
-- Clients can never write balances. All changes go through sim_trade().
-- ============================================================
alter table public.profiles
  add column if not exists sim_cash numeric(14,2) not null default 5000,
  add column if not exists sim_realized numeric(14,2) not null default 0;

create or replace function public.sim_league(ret numeric) returns text language sql immutable as $$
  select case when ret >= 61 then 'diamond' when ret >= 41 then 'platinum' when ret >= 26 then 'gold'
              when ret >= 11 then 'silver' when ret >= 2 then 'bronze' else 'green' end $$;

create table if not exists public.sim_positions (
  user_id uuid not null references auth.users on delete cascade,
  sym text not null, shares numeric(14,4) not null check (shares > 0), avg_cost numeric(14,4) not null,
  primary key (user_id, sym));
create table if not exists public.sim_fills (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  sym text not null, side text not null check (side in ('buy','sell')),
  qty numeric(14,4) not null check (qty > 0), px numeric(14,4) not null check (px > 0),
  pl numeric(14,2), pl_pct numeric(8,2), created_at timestamptz not null default now());
alter table public.sim_positions enable row level security;
alter table public.sim_fills enable row level security;
drop policy if exists "own positions read" on public.sim_positions;
create policy "own positions read" on public.sim_positions for select to authenticated using (user_id = auth.uid());
drop policy if exists "own fills read" on public.sim_fills;
create policy "own fills read" on public.sim_fills for select to authenticated using (user_id = auth.uid());
-- no insert/update/delete policies: writes only through the security definer function below

-- Atomic sim trade. NOTE: p_price comes from the client in this prototype; before launch, read it from a server-side quote table instead.
create or replace function public.sim_trade(p_sym text, p_side text, p_qty numeric, p_price numeric)
returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); pos public.sim_positions; v_pl numeric; v_pct numeric; v_cash numeric;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if p_qty <= 0 or p_price <= 0 then raise exception 'bad order'; end if;
  select sim_cash into v_cash from public.profiles where id = uid for update;
  select * into pos from public.sim_positions where user_id = uid and sym = p_sym for update;
  if p_side = 'buy' then
    if p_qty * p_price > v_cash then raise exception 'not enough buying power'; end if;
    insert into public.sim_positions(user_id, sym, shares, avg_cost) values (uid, p_sym, p_qty, p_price)
      on conflict (user_id, sym) do update set
        avg_cost = (public.sim_positions.shares * public.sim_positions.avg_cost + p_qty * p_price) / (public.sim_positions.shares + p_qty),
        shares = public.sim_positions.shares + p_qty;
    update public.profiles set sim_cash = sim_cash - p_qty * p_price where id = uid;
  elsif p_side = 'sell' then
    if pos.shares is null or pos.shares < p_qty then raise exception 'not enough shares'; end if;
    v_pl := (p_price - pos.avg_cost) * p_qty; v_pct := (p_price / pos.avg_cost - 1) * 100;
    if pos.shares = p_qty then delete from public.sim_positions where user_id = uid and sym = p_sym;
    else update public.sim_positions set shares = shares - p_qty where user_id = uid and sym = p_sym; end if;
    update public.profiles set sim_cash = sim_cash + p_qty * p_price, sim_realized = sim_realized + v_pl where id = uid;
  else raise exception 'bad side'; end if;
  insert into public.sim_fills(user_id, sym, side, qty, px, pl, pl_pct) values (uid, p_sym, p_side, p_qty, p_price, v_pl, v_pct);
  return json_build_object('cash', (select sim_cash from public.profiles where id = uid),
                           'realized', (select sim_realized from public.profiles where id = uid));
end $$;
revoke all on function public.sim_trade(text,text,numeric,numeric) from public, anon;
grant execute on function public.sim_trade(text,text,numeric,numeric) to authenticated;
-- sim_cash and sim_realized are not in the profiles update grant, so users cannot edit them.
-- Leaderboard view: public profiles ranked by return (sim_realized / 5000).
-- Streak boost: a current streak of 7 days lifts a trader 1 league, 30 days lifts them 2 leagues (never above Diamond). A streak only counts while it is alive (last open today or yesterday, UTC).
create or replace function public.sim_league_boosted(ret numeric, streak int, last_active date) returns text language sql stable as $$
  with t as (
    select (case when ret >= 61 then 5 when ret >= 41 then 4 when ret >= 26 then 3 when ret >= 11 then 2 when ret >= 2 then 1 else 0 end) as base,
           (case when last_active >= (now() at time zone 'utc')::date - 1 then (case when streak >= 30 then 2 when streak >= 7 then 1 else 0 end) else 0 end) as bonus)
  select (array['green','bronze','silver','gold','platinum','diamond'])[least(5, base + bonus) + 1] from t $$;
create or replace view public.leaderboard as
  select handle, name, hue, round(sim_realized / 50, 2) as ret_pct,
         public.sim_league_boosted(sim_realized / 50, streak, last_active) as league,
         public.sim_league(sim_realized / 50) as base_league
  from public.profiles where pub and handle is not null order by sim_realized desc limit 100;
grant select on public.leaderboard to authenticated;

-- ============================================================
-- Billing (Stripe). Written ONLY by the stripe-webhook Edge Function (service role). Users can read their own row.
-- ============================================================
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users on delete cascade,
  stripe_customer_id text unique not null,
  stripe_subscription_id text unique,
  status text not null,                 -- trialing | active | past_due | canceled | incomplete ...
  plan text,                            -- monthly | annual
  trial_end timestamptz, current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now());
alter table public.subscriptions enable row level security;
drop policy if exists "own subscription read" on public.subscriptions;
create policy "own subscription read" on public.subscriptions for select to authenticated using (user_id = auth.uid());
-- no insert/update/delete policy: clients cannot grant themselves Premium.
-- Webhook idempotency: Stripe retries, so record handled event ids.
create table if not exists public.stripe_events (id text primary key, received_at timestamptz not null default now());
alter table public.stripe_events enable row level security;   -- no policies: service role only

-- One-off ad payments ($19.95). Written only by the stripe-webhook function; the team reviews these next to ad_requests.
create table if not exists public.ad_payments (
  session_id text primary key, user_id uuid references auth.users on delete set null,
  pack text, company text, symbol text, amount_cents integer, status text, created_at timestamptz not null default now());
alter table public.ad_payments enable row level security;   -- no policies: service role only
