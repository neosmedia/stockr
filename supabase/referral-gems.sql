-- Referral reward: 25 gems for every successful referral, on top of 1 day of Premium and 1 copy trade credit.
-- Run after referrals.sql and gem-shop.sql (needs profiles.gems and emit_event). Safe to re-run. It replaces claim_referral(); nothing else changes.
-- Gems are awarded once per new account, inside the same insert that records the referral, so a repeat claim cannot pay twice.
create or replace function public.claim_referral(code text) returns boolean
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); ref uuid; made timestamptz; added int; total int;
begin
  if me is null then return false; end if;
  select created_at into made from public.profiles where id = me;
  if made is null or made < now() - interval '3 days' then return false; end if;
  select id into ref from public.profiles where referral_code = lower(code);
  if ref is null or ref = me then return false; end if;
  insert into public.referrals (referrer_id, referred_id) values (ref, me) on conflict (referred_id) do nothing;
  get diagnostics added = row_count;
  if added = 1 then
    update public.profiles
       set premium_until = greatest(coalesce(premium_until, now()), now()) + interval '1 day',
           copy_credits = copy_credits + 1,
           gems = gems + 25
     where id = ref
     returning gems into total;
    perform public.emit_event('gems.awarded', ref, jsonb_build_object('gems', 25, 'total', total, 'reason', 'referral'));
  end if;
  return true;
end $$;
revoke all on function public.claim_referral(text) from public, anon;
grant execute on function public.claim_referral(text) to authenticated;
