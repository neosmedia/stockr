-- Stockr MVP schema for Supabase. Paste into SQL Editor and run once.
-- Safe to re-run: every statement is idempotent.

create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  sid        text not null unique check (sid ~ '^[0-9]{6}$'),             -- Stockr ID, 6 digits, assigned once
  handle     text check (handle ~ '^[a-z0-9_]{3,20}$'
                    and lower(handle) not in ('admin','stockr','support','root','official','staff','help')),
  name       text check (char_length(name) <= 40),
  bio        text check (char_length(bio) <= 140),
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

-- Usernames are unique ignoring case.
create unique index if not exists profiles_handle_key on public.profiles (lower(handle)) where handle is not null;

-- Random unused 6-digit Stockr ID.
create or replace function public.gen_sid() returns text
language plpgsql as $$
declare s text;
begin
  loop
    s := (100000 + floor(random() * 900000))::int::text;
    exit when not exists (select 1 from public.profiles where sid = s);
  end loop;
  return s;
end $$;

-- Every new auth user (email code or Google) gets a profile row with a Stockr ID.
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
     and lower(h) not in ('admin','stockr','support','root','official','staff','help')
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

-- Daily streak: call once per app open. Same day = no change, next day = +1, a gap resets to 1. Uses UTC dates.
create or replace function public.touch_streak() returns table (streak int, best_streak int)
language plpgsql security definer set search_path = public as $$
declare t date := (now() at time zone 'utc')::date; r public.profiles;
begin
  select * into r from public.profiles where id = auth.uid() for update;
  if not found then return; end if;
  if r.last_active is distinct from t then
    r.streak := case when r.last_active = t - 1 then r.streak + 1 else 1 end;
    update public.profiles p set streak = r.streak, best_streak = greatest(p.best_streak, r.streak), last_active = t where p.id = r.id;
  end if;
  return query select p.streak, p.best_streak from public.profiles p where p.id = r.id;
end $$;
revoke all on function public.touch_streak() from public, anon;
grant execute on function public.touch_streak() to authenticated;

-- Row level security: signed-in users read public profiles and their own; they edit only their own row.
alter table public.profiles enable row level security;
drop policy if exists "read public or own" on public.profiles;
create policy "read public or own" on public.profiles for select to authenticated
  using (pub or id = (select auth.uid()));
drop policy if exists "update own" on public.profiles;
create policy "update own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Column level grants: people can never change their Stockr ID, id or timestamps.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
-- streak, best_streak, last_active and points are not listed: only the server can change them.
grant update (handle, name, bio, hue, pub, markets, level, goal, workflows, onboarded, linkedin, x_handle, telegram, discord) on public.profiles to authenticated;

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
