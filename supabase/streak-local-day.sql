-- Run once in the Supabase SQL editor on an existing project. It replaces the streak function so streaks follow each person's own calendar day.
-- Daily streak: the app calls this once each time it opens (and when onboarding finishes).
-- Same day = no change. The next day = +1. A missed day starts again at 1 (today's login is day 1 of the new streak). best_streak keeps the record.
-- local_day is the person's own calendar date, so the streak follows their midnight. It is accepted only within one day of UTC (no cheating with far dates)
-- and never moves backwards, so opening the app twice in a day, or changing the clock, cannot add days.
drop function if exists public.touch_streak();
create or replace function public.touch_streak(local_day date default null) returns table (streak int, best_streak int)
language plpgsql security definer set search_path = public as $$
declare u date := (now() at time zone 'utc')::date; t date; r public.profiles;
begin
  t := case when local_day is not null and abs(local_day - u) <= 1 then local_day else u end;
  select * into r from public.profiles where id = auth.uid() for update;
  if not found then return; end if;
  if r.last_active is null or t > r.last_active then
    r.streak := case when r.last_active = t - 1 then r.streak + 1 else 1 end;
    update public.profiles p set streak = r.streak, best_streak = greatest(p.best_streak, r.streak), last_active = t where p.id = r.id;
  end if;
  return query select p.streak, p.best_streak from public.profiles p where p.id = r.id;
end $$;
revoke all on function public.touch_streak(date) from public, anon;
grant execute on function public.touch_streak(date) to authenticated;
