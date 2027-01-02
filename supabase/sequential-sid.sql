-- Switch an EXISTING Stocker database to sequential Stocker IDs (000001, 000002, ...). Paste into the Supabase SQL Editor and run once.
-- New projects do not need this: schema.sql already does it.
--
-- WARNING: this renumbers every existing profile in sign-up order (oldest account becomes 000001).
-- Anyone who already saw a different ID will see a new one. Do this before real users share their IDs.
-- If you would rather keep existing IDs and only number NEW people from now on, run only steps 1, 2 and 4 and
-- change step 4's value to the highest sequential number you want to start after (for example 1000).

-- 1. The counter
create sequence if not exists public.sid_seq minvalue 1 start 1;

-- 2. Allow 6 or more digits
alter table public.profiles drop constraint if exists profiles_sid_check;
alter table public.profiles add constraint profiles_sid_check check (sid ~ '^[0-9]{6,}$');

-- 3. Renumber existing profiles by sign-up time. Two passes so two rows never hold the same ID mid-way.
with ordered as (select id, row_number() over (order by created_at, id) as n from public.profiles)
update public.profiles p set sid = (10000000000 + o.n)::text from ordered o where p.id = o.id;
update public.profiles set sid = case when (sid::bigint - 10000000000) < 1000000
                                      then lpad((sid::bigint - 10000000000)::text, 6, '0')
                                      else (sid::bigint - 10000000000)::text end
 where sid::bigint >= 10000000001;

-- 4. Next new person gets the next number
select setval('public.sid_seq', greatest((select count(*) from public.profiles), 1), (select count(*) > 0 from public.profiles));

-- 5. The new generator (same as schema.sql)
create or replace function public.gen_sid() returns text
language plpgsql as $$
declare n bigint;
begin
  n := nextval('public.sid_seq');
  return case when n < 1000000 then lpad(n::text, 6, '0') else n::text end;
end $$;
revoke all on function public.gen_sid() from public, anon, authenticated;

-- Check: the newest IDs, then the next one a new person would get
select sid, handle, created_at from public.profiles order by created_at desc limit 5;
