-- Stocker feedback inbox. People send feedback from the account menu.
-- Safe to run again. Read messages in the Supabase dashboard (Table editor > feedback).
create table if not exists public.feedback (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid default auth.uid() references auth.users(id) on delete set null,
  kind       text not null check (kind in ('idea','bug','other')),
  message    text not null check (char_length(message) between 3 and 2000),
  page       text check (char_length(page) <= 60),
  ua         text check (char_length(ua) <= 200),
  created_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
drop policy if exists "insert own feedback" on public.feedback;
create policy "insert own feedback" on public.feedback for insert to authenticated
  with check (user_id = (select auth.uid()));
-- no select, update or delete policy: only you (dashboard / service role) can read messages.
revoke all on public.feedback from anon, authenticated;
grant insert (kind, message, page, ua) on public.feedback to authenticated;

-- At most 5 messages per person per hour, enforced on the server.
create or replace function public.feedback_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.feedback where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many messages. Try again later.' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.feedback_limit() from public, anon, authenticated;
drop trigger if exists feedback_limit_trg on public.feedback;
create trigger feedback_limit_trg before insert on public.feedback for each row execute function public.feedback_limit();
