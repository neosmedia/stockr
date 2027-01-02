-- Saves watchlist, favourites, follows, likes and call votes for signed-in people. Run after social.sql. Safe to re-run.
-- Everything is tied to auth.uid(). The browser cannot write for anyone else.

create table if not exists public.watchlist(
  user_id uuid not null references auth.users(id) on delete cascade,
  sym text not null check (char_length(sym) between 1 and 12),
  watched boolean not null default true,
  fav boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, sym));
alter table public.watchlist enable row level security;
drop policy if exists "watch own read" on public.watchlist;   create policy "watch own read"   on public.watchlist for select to authenticated using (user_id = auth.uid());
drop policy if exists "watch own add" on public.watchlist;    create policy "watch own add"    on public.watchlist for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "watch own change" on public.watchlist; create policy "watch own change" on public.watchlist for update to authenticated using (user_id = auth.uid());
drop policy if exists "watch own remove" on public.watchlist; create policy "watch own remove" on public.watchlist for delete to authenticated using (user_id = auth.uid());

-- Follow or unfollow by handle.
create or replace function public.set_follow(p_handle text, p_on boolean) returns boolean
language plpgsql security definer set search_path=public as $$
declare tgt uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into tgt from public.profiles where lower(handle) = lower(p_handle);
  if tgt is null or tgt = auth.uid() then return false; end if;
  if p_on then insert into public.follows(follower, followee) values (auth.uid(), tgt) on conflict do nothing;
  else delete from public.follows where follower = auth.uid() and followee = tgt; end if;
  return true; end $$;
grant execute on function public.set_follow(text, boolean) to authenticated;

create or replace function public.set_like(p_post uuid, p_on boolean) returns boolean
language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_on then insert into public.post_likes(post, voter) values (p_post, auth.uid()) on conflict do nothing;
  else delete from public.post_likes where post = p_post and voter = auth.uid(); end if;
  return true; end $$;
grant execute on function public.set_like(uuid, boolean) to authenticated;

-- p_dir is 'up', 'down', or null to clear the vote.
create or replace function public.set_vote(p_post uuid, p_dir text) returns boolean
language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_dir is null then delete from public.call_votes where post = p_post and voter = auth.uid();
  elsif p_dir in ('up','down') then
    insert into public.call_votes(post, voter, dir) values (p_post, auth.uid(), p_dir)
    on conflict (post, voter) do update set dir = excluded.dir;
  else return false; end if;
  return true; end $$;
grant execute on function public.set_vote(uuid, text) to authenticated;

-- Everything the app restores after sign-in.
create or replace function public.my_lists() returns json
language sql stable security definer set search_path=public as $$
  select json_build_object(
    'watch',     coalesce((select json_agg(json_build_object('sym', sym, 'watched', watched, 'fav', fav) order by created_at) from public.watchlist where user_id = auth.uid()), '[]'::json),
    'following', coalesce((select json_agg(p.handle) from public.follows f join public.profiles p on p.id = f.followee where f.follower = auth.uid()), '[]'::json),
    'liked',     coalesce((select json_agg(post) from public.post_likes where voter = auth.uid()), '[]'::json),
    'votes',     coalesce((select json_object_agg(post, dir) from public.call_votes where voter = auth.uid()), '{}'::json)) $$;
grant execute on function public.my_lists() to authenticated;

-- If the table already existed from an earlier run without the watched column:
alter table public.watchlist add column if not exists watched boolean not null default true;
