-- Run once in the Supabase SQL editor on an existing project. Adds short referral codes, the referrals table and the two functions the app uses.
-- Referrals. Every profile gets a short code (for example k7m2xq) used in links like https://stockr.ai/r/k7m2xq.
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
create or replace function public.claim_referral(code text) returns boolean
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); ref uuid; made timestamptz;
begin
  if me is null then return false; end if;
  select created_at into made from public.profiles where id = me;
  if made is null or made < now() - interval '3 days' then return false; end if;
  select id into ref from public.profiles where referral_code = lower(code);
  if ref is null or ref = me then return false; end if;
  insert into public.referrals (referrer_id, referred_id) values (ref, me) on conflict (referred_id) do nothing;
  return true;
end $$;
revoke all on function public.claim_referral(text) from public, anon;
grant execute on function public.claim_referral(text) to authenticated;

-- The people who joined with my link, newest first (username and name only).
create or replace function public.my_referrals() returns table (handle text, name text, joined_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.handle, p.name, r.created_at from public.referrals r join public.profiles p on p.id = r.referred_id
  where r.referrer_id = auth.uid() order by r.created_at desc limit 200
$$;
revoke all on function public.my_referrals() from public, anon;
grant execute on function public.my_referrals() to authenticated;
