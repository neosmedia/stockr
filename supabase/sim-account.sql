-- Stocker simulated account in the database. Run after feature-flags.sql. Safe to re-run.
-- Fixes six gaps: (1) trades are saved, (2) the account loads on sign-in (my_sim), (3) prices are checked against a server quote cache,
-- (4) copy allocations are saved, (5) stopping a copy returns the money, (6) orders are rate limited on the server.
-- Browsers can never write cash, positions or fills directly. Everything goes through the functions below.

-- Server-side quote cache. Filled by the `quotes` edge function with the service role. Users cannot read or write it.
create table if not exists public.quote_cache (
  sym text primary key, price_usd numeric(14,4) not null check (price_usd > 0), updated_at timestamptz not null default now());
alter table public.quote_cache enable row level security;      -- no policies on purpose

alter table public.sim_fills add column if not exists src text not null default 'order', add column if not exists from_handle text;

-- Copy allocations: money set aside to mirror a trader. Returned when you stop copying or when a new sprint resets the balance.
create table if not exists public.sim_copies (
  user_id uuid not null references auth.users on delete cascade, handle text not null, amt numeric(14,2) not null check (amt > 0),
  created_at timestamptz not null default now(), primary key (user_id, handle));
alter table public.sim_copies enable row level security;
drop policy if exists "own copies read" on public.sim_copies;
create policy "own copies read" on public.sim_copies for select to authenticated using (user_id = auth.uid());

-- Trade. p_price is in US dollars per share (the app converts other currencies). The server rejects:
--   more than 20 orders in a minute, and a price more than 3% away from the cached quote when that quote is under 3 days old.
-- Symbols with no cached quote (non-US or illustrative prices) are accepted as sent. Fill the cache for them before real prizes.
drop function if exists public.sim_trade(text,text,numeric,numeric);
create or replace function public.sim_trade(p_sym text, p_side text, p_qty numeric, p_price numeric, p_src text default 'order', p_from text default null)
returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); pos public.sim_positions; v_pl numeric; v_pct numeric; v_cash numeric; q public.quote_cache;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if p_qty <= 0 or p_price <= 0 then raise exception 'bad order'; end if;
  if p_src not in ('order','copy') then p_src := 'order'; end if;
  if (select count(*) from public.sim_fills where user_id = uid and created_at > now() - interval '1 minute') >= 20 then raise exception 'too many orders, try again in a minute'; end if;
  select * into q from public.quote_cache where sym = upper(p_sym);
  if found and q.updated_at > now() - interval '3 days' and abs(p_price / q.price_usd - 1) > 0.03 then raise exception 'price moved, refresh and try again'; end if;
  select sim_cash into v_cash from public.profiles where id = uid for update;
  select * into pos from public.sim_positions where user_id = uid and sym = p_sym for update;
  if p_side = 'buy' then
    if p_qty * p_price > v_cash + 0.005 then raise exception 'not enough buying power'; end if;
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
  insert into public.sim_fills(user_id, sym, side, qty, px, pl, pl_pct, src, from_handle) values (uid, p_sym, p_side, p_qty, p_price, v_pl, v_pct, p_src, left(p_from, 40));
  return json_build_object('cash', (select sim_cash from public.profiles where id = uid), 'realized', (select sim_realized from public.profiles where id = uid));
end $$;
revoke all on function public.sim_trade(text,text,numeric,numeric,text,text) from public, anon;
grant execute on function public.sim_trade(text,text,numeric,numeric,text,text) to authenticated;

create or replace function public.copy_start(p_handle text, p_amt numeric) returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_cash numeric;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if p_amt <= 0 or char_length(p_handle) not between 2 and 40 then raise exception 'bad copy'; end if;
  if exists (select 1 from public.sim_copies where user_id = uid and handle = p_handle) then raise exception 'already copying'; end if;
  select sim_cash into v_cash from public.profiles where id = uid for update;
  if p_amt > v_cash then raise exception 'not enough buying power'; end if;
  insert into public.sim_copies(user_id, handle, amt) values (uid, p_handle, p_amt);
  update public.profiles set sim_cash = sim_cash - p_amt where id = uid;
  return json_build_object('cash', v_cash - p_amt);
end $$;

create or replace function public.copy_stop(p_handle text) returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_amt numeric;
begin
  if uid is null then raise exception 'not signed in'; end if;
  delete from public.sim_copies where user_id = uid and handle = p_handle returning amt into v_amt;
  if v_amt is null then raise exception 'not copying that trader'; end if;
  update public.profiles set sim_cash = sim_cash + v_amt where id = uid;
  return json_build_object('cash', (select sim_cash from public.profiles where id = uid), 'returned', v_amt);
end $$;
revoke all on function public.copy_start(text,numeric), public.copy_stop(text) from public, anon;
grant execute on function public.copy_start(text,numeric), public.copy_stop(text) to authenticated;

-- The weekly reload from feature-flags.sql, plus: copy allocations end with the old balance.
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
  delete from public.sim_copies where user_id = uid;
  update public.profiles set sim_cash = 5000, claimed_week = wk where id = uid;
  insert into public.reload_ledger(user_id, week, cash_before, positions_cleared) values (uid, wk, p.sim_cash, v_cleared);
  perform public.emit_event('reload.claimed', uid, jsonb_build_object('week', wk, 'cash', 5000, 'positions_cleared', v_cleared));
  return json_build_object('week', wk, 'cash', 5000, 'positions_cleared', v_cleared);
end $$;
revoke all on function public.claim_weekly_reload() from public, anon;
grant execute on function public.claim_weekly_reload() to authenticated;

-- Everything the app needs to restore the account after sign-in or a refresh.
create or replace function public.my_sim() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'cash', p.sim_cash, 'realized', p.sim_realized,
    'positions', coalesce((select json_agg(json_build_object('sym', s.sym, 'shares', s.shares, 'avg', s.avg_cost) order by s.sym) from public.sim_positions s where s.user_id = p.id), '[]'::json),
    'fills', coalesce((select json_agg(f order by f.ts desc) from (select id, sym, side, qty, px, pl, pl_pct as "plPct", src, from_handle as "from", (extract(epoch from created_at) * 1000)::bigint as ts
                       from public.sim_fills where user_id = p.id order by created_at desc limit 200) f), '[]'::json),
    'copies', coalesce((select json_agg(json_build_object('handle', c.handle, 'amt', c.amt)) from public.sim_copies c where c.user_id = p.id), '[]'::json))
  from public.profiles p where p.id = auth.uid() $$;
revoke all on function public.my_sim() from public, anon;
grant execute on function public.my_sim() to authenticated;
