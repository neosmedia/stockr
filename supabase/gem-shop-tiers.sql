-- Gem shop tiers: gems buy paper cash that goes straight onto the balance. Play money only, no cash value.
-- Run after gem-shop.sql and sim-account.sql. Safe to re-run.
--   tier 1: $500 for 10 gems     tier 4: $2,750 for 40 gems
--   tier 2: $1,000 for 20 gems   tier 5: $3,500 for 50 gems
--   tier 3: $2,000 for 30 gems   tier 6: $7,500 for 100 gems
-- The app shows the same list (GEM_TIERS in the challenge component). Change both together.
-- sim_realized is untouched, so the league return is still measured on the starting $5,000.
-- Old $5,000 vouchers bought before this change can still be added with redeem_paper_cash().

drop function if exists public.buy_paper_cash();

create or replace function public.buy_paper_cash(p_tier int) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); p public.profiles;
  amounts int[] := array[500, 1000, 2000, 2750, 3500, 7500];
  costs   int[] := array[10, 20, 30, 40, 50, 100];
  amt int; cost int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if p_tier is null or p_tier < 1 or p_tier > array_length(amounts, 1) then raise exception 'unknown tier'; end if;
  if not (public.flag_on('paper_money')) then raise exception 'paper money is off'; end if;
  amt := amounts[p_tier]; cost := costs[p_tier];
  select * into p from public.profiles where id = uid for update;
  if p.gems < cost then raise exception 'not enough gems'; end if;
  update public.profiles set gems = gems - cost, sim_cash = sim_cash + amt where id = uid;
  perform public.emit_event('paper_cash.bought', uid, jsonb_build_object('tier', p_tier, 'cash', amt, 'gems', cost, 'gems_left', p.gems - cost));
  return json_build_object('gems', p.gems - cost, 'cash', p.sim_cash + amt, 'amount', amt);
end $$;

revoke all on function public.buy_paper_cash(int) from public, anon;
grant execute on function public.buy_paper_cash(int) to authenticated;
