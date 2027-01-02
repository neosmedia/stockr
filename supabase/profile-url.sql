-- Run once in the Supabase SQL editor on an existing project. Adds profile_path (for example /u/tyler_ltd) and the public_profile function behind the public /u/username page.

-- Public profile address, kept in step with the username automatically (a generated column nobody can edit). Join it to your site address: https://stockerup.com + profile_path.
alter table public.profiles add column if not exists profile_path text generated always as (case when handle is null then null else '/u/' || lower(handle) end) stored;

-- Public profile card for the /u/username page. Visitors who are not signed in can call this; it returns only the fields a person chose to make public (nothing when their profile is private).
drop function if exists public.public_profile(text);
create or replace function public.public_profile(h text)
returns table (handle text, name text, sid text, bio text, hue int, streak int, best_streak int)
language sql stable security definer set search_path = public as $$
  select p.handle, p.name, p.sid, p.bio, p.hue, p.streak, p.best_streak
  from public.profiles p where lower(p.handle) = lower(h) and p.pub and p.handle is not null limit 1
$$;
revoke all on function public.public_profile(text) from public;
grant execute on function public.public_profile(text) to anon, authenticated;
