-- Stocker gem shop: one free gem a day, and 10 gems buy $5,000 of paper cash held as a voucher you can add to your balance any time.
-- Run after feature-flags.sql (needs profiles.gems and profiles.sim_cash). Safe to re-run.
-- The browser cannot edit gems, vouchers or cash directly (they are not in the profiles update grant). Every change goes through these functions.

alter table public.profiles
  add column if not exists cash_vouchers  int  not null default 0 check (cash_vouchers >= 0),
  add column if not exists last_gem_claim date;

-- 1 gem per calendar day. The day is the user's local day, sent by the app; the server only accepts a day that is not before the last claim and not in the future (UTC+14 is the latest zone).
create or replace function public.claim_daily_gem(p_day date default null) returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p public.profiles; d date;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select * into p from public.profiles where id = uid for update;
  d := coalesce(p_day, (now() at time zone 'utc')::date);
  if d > (now() at time zone 'utc')::date + 1 then d := (now() at time zone 'utc')::date; end if;
  if p.last_gem_claim is not null and d <= p.last_gem_claim then return json_build_object('claimed', false, 'gems', p.gems); end if;
  update public.profiles set gems = gems + 1, last_gem_claim = d where id = uid;
  perform public.emit_event('gems.awarded', uid, jsonb_build_object('gems', 1, 'total', p.gems + 1, 'reason', 'daily'));
  return json_build_object('claimed', true, 'gems', p.gems + 1);
end $$;

create or replace function public.buy_paper_cash() returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p public.profiles;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select * into p from public.profiles where id = uid for update;
  if p.gems < 10 then raise exception 'not enough gems'; end if;
  update public.profiles set gems = gems - 10, cash_vouchers = cash_vouchers + 1 where id = uid;
  return json_build_object('gems', p.gems - 10, 'vouchers', p.cash_vouchers + 1);
end $$;

create or replace function public.redeem_paper_cash() returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p public.profiles;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select * into p from public.profiles where id = uid for update;
  if p.cash_vouchers < 1 then raise exception 'no paper cash to add'; end if;
  update public.profiles set cash_vouchers = cash_vouchers - 1, sim_cash = sim_cash + 5000 where id = uid;   -- sim_realized is untouched, so league return does not change
  return json_build_object('cash', p.sim_cash + 5000, 'vouchers', p.cash_vouchers - 1);
end $$;

revoke all on function public.claim_daily_gem(date), public.buy_paper_cash(), public.redeem_paper_cash() from public, anon;
grant execute on function public.claim_daily_gem(date), public.buy_paper_cash(), public.redeem_paper_cash() to authenticated;

-- my_flags() now also returns the paper-cash voucher count and the last daily claim, so the app can restore them after a refresh.
-- Same as the version in feature-flags.sql plus two keys.
create or replace function public.my_flags() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'flags', (select coalesce(jsonb_object_agg(f.key, public.flag_on(f.key)), '{}'::jsonb) from public.feature_flags f),
    'me', (select jsonb_build_object('paper_money_on', p.paper_money_on, 'gems', p.gems, 'gem_league', p.gem_league,
                                     'claimed_week', p.claimed_week, 'real_funds_status', p.real_funds_status,
                                     'streak', p.streak, 'best_streak', p.best_streak,
                                     'cash_vouchers', p.cash_vouchers, 'last_gem_claim', p.last_gem_claim)
           from public.profiles p where p.id = auth.uid())) $$;
grant execute on function public.my_flags() to anon, authenticated;
