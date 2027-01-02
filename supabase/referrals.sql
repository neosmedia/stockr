-- Run once in the Supabase SQL editor (safe to run again). Adds short referral codes, the referrals table, and the rewards: 1 day of Premium and 1 copy trade credit per referral.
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

