-- Stocker daily gem wheel: spin once every 24 hours (rolling clock) for 1 to 10 gems, then claim them.
-- The server picks the result, so the wheel cannot be gamed from the browser. Spin power only changes how the wheel animates.
-- Run after gem-shop.sql. Safe to re-run. Do not re-run gem-shop.sql afterwards without re-running this file.
alter table public.profiles add column if not exists last_gem_claim_at timestamptz;
alter table public.profiles add column if not exists pending_gems int not null default 0 check (pending_gems between 0 and 10);

-- Carry over the old date-based claim so nobody can spin twice right after this runs.
update public.profiles set last_gem_claim_at = last_gem_claim::timestamptz where last_gem_claim is not null and last_gem_claim_at is null;

drop function if exists public.claim_daily_gem(date);
drop function if exists public.claim_daily_gem();

-- Step 1: spin. Starts the 24 hour clock and holds the prize until it is claimed.
create or replace function public.spin_daily_wheel() returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p public.profiles; n int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select * into p from public.profiles where id = uid for update;
  if p.pending_gems > 0 then   -- spun but not claimed yet: show the same prize again
    return json_build_object('spun', true, 'amount', p.pending_gems, 'at', p.last_gem_claim_at, 'pending', true);
  end if;
  if p.last_gem_claim_at is not null and now() < p.last_gem_claim_at + interval '24 hours' then
    return json_build_object('spun', false, 'at', p.last_gem_claim_at);
  end if;
  n := 1 + floor(random() * 10)::int;   -- 1 to 10, equal odds
  update public.profiles set pending_gems = n, last_gem_claim_at = now() where id = uid;
  return json_build_object('spun', true, 'amount', n, 'at', now());
end $$;

-- Step 2: claim. Moves the held prize into the gem balance.
create or replace function public.claim_spin_gems() returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p public.profiles; n int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select * into p from public.profiles where id = uid for update;
  n := p.pending_gems;
  if n < 1 then return json_build_object('claimed', false, 'gems', p.gems); end if;
  update public.profiles set gems = gems + n, pending_gems = 0 where id = uid;
  perform public.emit_event('gems.awarded', uid, jsonb_build_object('gems', n, 'total', p.gems + n, 'reason', 'daily_wheel'));
  return json_build_object('claimed', true, 'amount', n, 'gems', p.gems + n);
end $$;

revoke all on function public.spin_daily_wheel() from public, anon;
revoke all on function public.claim_spin_gems() from public, anon;
grant execute on function public.spin_daily_wheel() to authenticated;
grant execute on function public.claim_spin_gems() to authenticated;

create or replace function public.my_flags() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'flags', (select coalesce(jsonb_object_agg(f.key, public.flag_on(f.key)), '{}'::jsonb) from public.feature_flags f),
    'me', (select jsonb_build_object('paper_money_on', p.paper_money_on, 'gems', p.gems, 'gem_league', p.gem_league,
                                     'claimed_week', p.claimed_week, 'real_funds_status', p.real_funds_status,
                                     'streak', p.streak, 'best_streak', p.best_streak,
                                     'cash_vouchers', p.cash_vouchers, 'last_gem_claim', p.last_gem_claim,
                                     'last_gem_claim_at', p.last_gem_claim_at, 'pending_gems', p.pending_gems)
           from public.profiles p where p.id = auth.uid())) $$;
grant execute on function public.my_flags() to anon, authenticated;
