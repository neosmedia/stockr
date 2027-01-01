-- Stockr daily gems v2: claim every 24 hours (rolling, not calendar day) for a random 1 to 5 gems, decided on the server.
-- Run after gem-shop.sql. Safe to re-run.
alter table public.profiles add column if not exists last_gem_claim_at timestamptz;

-- Carry over the old date-based claim so nobody can claim twice right after this runs.
update public.profiles set last_gem_claim_at = last_gem_claim::timestamptz where last_gem_claim is not null and last_gem_claim_at is null;

drop function if exists public.claim_daily_gem(date);
create or replace function public.claim_daily_gem() returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p public.profiles; n int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select * into p from public.profiles where id = uid for update;
  if p.last_gem_claim_at is not null and now() < p.last_gem_claim_at + interval '24 hours' then
    return json_build_object('claimed', false, 'gems', p.gems, 'at', p.last_gem_claim_at);
  end if;
  n := 1 + floor(random() * 5)::int;   -- 1, 2, 3, 4 or 5
  update public.profiles set gems = gems + n, last_gem_claim_at = now() where id = uid;
  perform public.emit_event('gems.awarded', uid, jsonb_build_object('gems', n, 'total', p.gems + n, 'reason', 'daily'));
  return json_build_object('claimed', true, 'amount', n, 'gems', p.gems + n, 'at', now());
end $$;
revoke all on function public.claim_daily_gem() from public, anon;
grant execute on function public.claim_daily_gem() to authenticated;

create or replace function public.my_flags() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'flags', (select coalesce(jsonb_object_agg(f.key, public.flag_on(f.key)), '{}'::jsonb) from public.feature_flags f),
    'me', (select jsonb_build_object('paper_money_on', p.paper_money_on, 'gems', p.gems, 'gem_league', p.gem_league,
                                     'claimed_week', p.claimed_week, 'real_funds_status', p.real_funds_status,
                                     'streak', p.streak, 'best_streak', p.best_streak,
                                     'cash_vouchers', p.cash_vouchers, 'last_gem_claim', p.last_gem_claim,
                                     'last_gem_claim_at', p.last_gem_claim_at)
           from public.profiles p where p.id = auth.uid())) $$;
grant execute on function public.my_flags() to anon, authenticated;
