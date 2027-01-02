-- Stocker networking layer: follows, posts, calls (predictions with crowd odds), likes, replies, votes, notifications.
-- Run after schema.sql. Safe to re-run. Assumes public.profiles(id uuid primary key, handle text).
-- All writes go through the signed-in user's own id (RLS). Counts are computed by views so they cannot be forged from the browser.

create table if not exists public.follows(
  follower uuid not null references public.profiles(id) on delete cascade,
  followee uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(follower,followee), check(follower<>followee));

create table if not exists public.posts(
  id uuid primary key default gen_random_uuid(),
  author uuid not null references public.profiles(id) on delete cascade,
  body text not null check(char_length(body) between 1 and 500),
  -- A call: where a stock closes, and when it resolves. Null for a plain post.
  call_sym text, call_dir text check(call_dir in ('up','down')), call_by timestamptz, call_px numeric, call_result text check(call_result in ('right','wrong')),
  parent uuid references public.posts(id) on delete cascade,   -- set for replies
  created_at timestamptz not null default now());
create index if not exists posts_feed on public.posts(created_at desc) where parent is null;

create table if not exists public.post_likes(post uuid references public.posts(id) on delete cascade, voter uuid references public.profiles(id) on delete cascade, created_at timestamptz default now(), primary key(post,voter));
create table if not exists public.reposts(post uuid references public.posts(id) on delete cascade, voter uuid references public.profiles(id) on delete cascade, created_at timestamptz default now(), primary key(post,voter));
-- One vote per person per call. 'up' or 'down'.
create table if not exists public.call_votes(post uuid references public.posts(id) on delete cascade, voter uuid references public.profiles(id) on delete cascade, dir text not null check(dir in ('up','down')), created_at timestamptz default now(), primary key(post,voter));
create table if not exists public.endorsements(subject uuid references public.profiles(id) on delete cascade, endorser uuid references public.profiles(id) on delete cascade, skill text not null, primary key(subject,endorser,skill), check(subject<>endorser));
create table if not exists public.profile_views(subject uuid references public.profiles(id) on delete cascade, viewer uuid references public.profiles(id) on delete cascade, day date not null default current_date, primary key(subject,viewer,day));
create table if not exists public.notifications(
  id bigint generated always as identity primary key,
  recipient uuid not null references public.profiles(id) on delete cascade,
  actor uuid references public.profiles(id) on delete set null,
  kind text not null check(kind in ('follow','like','comment','copy','call','view')),
  post uuid references public.posts(id) on delete cascade,
  read boolean not null default false, created_at timestamptz not null default now());
create index if not exists notif_user on public.notifications(recipient,created_at desc);

alter table public.follows enable row level security; alter table public.posts enable row level security; alter table public.post_likes enable row level security;
alter table public.reposts enable row level security; alter table public.call_votes enable row level security; alter table public.endorsements enable row level security;
alter table public.profile_views enable row level security; alter table public.notifications enable row level security;

drop policy if exists "follows read" on public.follows;        create policy "follows read" on public.follows for select using (true);
drop policy if exists "follows add" on public.follows;         create policy "follows add" on public.follows for insert with check (follower=auth.uid());
drop policy if exists "follows remove" on public.follows;      create policy "follows remove" on public.follows for delete using (follower=auth.uid());
drop policy if exists "posts read" on public.posts;            create policy "posts read" on public.posts for select using (true);
drop policy if exists "posts add" on public.posts;             create policy "posts add" on public.posts for insert with check (author=auth.uid() and call_result is null);
drop policy if exists "posts remove" on public.posts;          create policy "posts remove" on public.posts for delete using (author=auth.uid());
drop policy if exists "likes read" on public.post_likes;       create policy "likes read" on public.post_likes for select using (true);
drop policy if exists "likes add" on public.post_likes;        create policy "likes add" on public.post_likes for insert with check (voter=auth.uid());
drop policy if exists "likes remove" on public.post_likes;     create policy "likes remove" on public.post_likes for delete using (voter=auth.uid());
drop policy if exists "reposts read" on public.reposts;        create policy "reposts read" on public.reposts for select using (true);
drop policy if exists "reposts add" on public.reposts;         create policy "reposts add" on public.reposts for insert with check (voter=auth.uid());
drop policy if exists "reposts remove" on public.reposts;      create policy "reposts remove" on public.reposts for delete using (voter=auth.uid());
drop policy if exists "votes read" on public.call_votes;       create policy "votes read" on public.call_votes for select using (true);
drop policy if exists "votes add" on public.call_votes;        create policy "votes add" on public.call_votes for insert with check (voter=auth.uid());
drop policy if exists "votes change" on public.call_votes;     create policy "votes change" on public.call_votes for update using (voter=auth.uid());
drop policy if exists "votes remove" on public.call_votes;     create policy "votes remove" on public.call_votes for delete using (voter=auth.uid());
drop policy if exists "endorse read" on public.endorsements;   create policy "endorse read" on public.endorsements for select using (true);
drop policy if exists "endorse add" on public.endorsements;    create policy "endorse add" on public.endorsements for insert with check (endorser=auth.uid());
drop policy if exists "endorse remove" on public.endorsements; create policy "endorse remove" on public.endorsements for delete using (endorser=auth.uid());
-- Profile views: anyone can add their own view; only the profile owner reads who viewed (the Premium screen decides how many names to show).
drop policy if exists "views add" on public.profile_views;     create policy "views add" on public.profile_views for insert with check (viewer=auth.uid());
drop policy if exists "views own" on public.profile_views;     create policy "views own" on public.profile_views for select using (subject=auth.uid());
drop policy if exists "notif own" on public.notifications;     create policy "notif own" on public.notifications for select using (recipient=auth.uid());
drop policy if exists "notif mark read" on public.notifications; create policy "notif mark read" on public.notifications for update using (recipient=auth.uid());

-- Notifications are written by triggers, never by the browser.
create or replace function public.notify_on_follow() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into notifications(recipient,actor,kind) values(new.followee,new.follower,'follow'); return new; end $$;
drop trigger if exists t_notify_follow on public.follows; create trigger t_notify_follow after insert on public.follows for each row execute function public.notify_on_follow();

create or replace function public.notify_on_like() returns trigger language plpgsql security definer set search_path=public as $$
declare a uuid; begin select author into a from posts where id=new.post; if a is not null and a<>new.voter then insert into notifications(recipient,actor,kind,post) values(a,new.voter,'like',new.post); end if; return new; end $$;
drop trigger if exists t_notify_like on public.post_likes; create trigger t_notify_like after insert on public.post_likes for each row execute function public.notify_on_like();

create or replace function public.notify_on_reply() returns trigger language plpgsql security definer set search_path=public as $$
declare a uuid; begin if new.parent is null then return new; end if; select author into a from posts where id=new.parent; if a is not null and a<>new.author then insert into notifications(recipient,actor,kind,post) values(a,new.author,'comment',new.parent); end if; return new; end $$;
drop trigger if exists t_notify_reply on public.posts; create trigger t_notify_reply after insert on public.posts for each row execute function public.notify_on_reply();

-- Crowd odds and track record. Security invoker so RLS still applies.
create or replace view public.call_odds with (security_invoker=true) as
  select p.id as post, count(*) filter (where v.dir='up') as up, count(*) filter (where v.dir='down') as down
  from public.posts p left join public.call_votes v on v.post=p.id where p.call_sym is not null group by p.id;
create or replace view public.call_record with (security_invoker=true) as
  select author, count(*) filter (where call_result is not null) as resolved, count(*) filter (where call_result='right') as right_calls
  from public.posts where call_sym is not null group by author;

-- Resolving calls: a server job (service role, never the browser) compares the official close with call_px and sets call_result once call_by has passed.
-- Example, run on a schedule:
--   update public.posts set call_result = case when (call_dir='up') = (:close > call_px) then 'right' else 'wrong' end where id=:post and call_result is null and call_by < now();
