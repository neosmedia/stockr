-- Saves reposts and replies (comments). Run after social.sql and persist-lists.sql. Safe to re-run.
-- A reply is a row in posts with parent set. All writes use the signed-in person's own id.

create or replace function public.set_repost(p_post uuid, p_on boolean) returns boolean
language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_on then insert into public.reposts(post, voter) values (p_post, auth.uid()) on conflict do nothing;
  else delete from public.reposts where post = p_post and voter = auth.uid(); end if;
  return true; end $$;
grant execute on function public.set_repost(uuid, boolean) to authenticated;

-- Adds a reply. Limited to 20 replies a minute per person.
create or replace function public.add_reply(p_post uuid, p_body text) returns json
language plpgsql security definer set search_path=public as $$
declare rid uuid; h text; b text := btrim(coalesce(p_body, ''));
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if char_length(b) < 1 or char_length(b) > 500 then raise exception 'reply must be 1 to 500 characters'; end if;
  if (select count(*) from public.posts where author = auth.uid() and created_at > now() - interval '1 minute') >= 20 then raise exception 'too many replies, try again in a minute'; end if;
  if not exists (select 1 from public.posts where id = p_post and parent is null) then raise exception 'post not found'; end if;
  insert into public.posts(author, body, parent) values (auth.uid(), b, p_post) returning id into rid;
  select handle into h from public.profiles where id = auth.uid();
  return json_build_object('id', rid, 'handle', h); end $$;
grant execute on function public.add_reply(uuid, text) to authenticated;

-- Replies for one post, oldest first.
create or replace function public.post_replies(p_post uuid) returns table(handle text, body text, created_at timestamptz)
language sql stable security definer set search_path=public as $$
  select p.handle, r.body, r.created_at from public.posts r join public.profiles p on p.id = r.author
  where r.parent = p_post order by r.created_at asc limit 100 $$;
grant execute on function public.post_replies(uuid) to anon, authenticated;

-- my_lists now also returns the posts you reposted.
create or replace function public.my_lists() returns json
language sql stable security definer set search_path=public as $$
  select json_build_object(
    'watch',     coalesce((select json_agg(json_build_object('sym', sym, 'watched', watched, 'fav', fav) order by created_at) from public.watchlist where user_id = auth.uid()), '[]'::json),
    'following', coalesce((select json_agg(p.handle) from public.follows f join public.profiles p on p.id = f.followee where f.follower = auth.uid()), '[]'::json),
    'liked',     coalesce((select json_agg(post) from public.post_likes where voter = auth.uid()), '[]'::json),
    'reposted',  coalesce((select json_agg(post) from public.reposts where voter = auth.uid()), '[]'::json),
    'votes',     coalesce((select json_object_agg(post, dir) from public.call_votes where voter = auth.uid()), '{}'::json)) $$;
grant execute on function public.my_lists() to authenticated;
