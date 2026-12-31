-- Profile photo: the Google (SSO) picture URL is copied into profiles.avatar_url on first sign-in.
-- Empty string means the person chose initials. Run in the Supabase SQL editor.
alter table public.profiles add column if not exists avatar_url text;

drop function if exists public.public_profile(text);
create or replace function public.public_profile(h text)
returns table (handle text, name text, sid text, bio text, hue int, streak int, best_streak int, avatar_url text)
language sql stable security definer set search_path = public as $$
  select p.handle, p.name, p.sid, p.bio, p.hue, p.streak, p.best_streak, nullif(p.avatar_url,'')
  from public.profiles p where lower(p.handle) = lower(h) and p.pub and p.handle is not null limit 1
$$;
revoke all on function public.public_profile(text) from public;
grant execute on function public.public_profile(text) to anon, authenticated;
