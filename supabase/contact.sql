-- Stocker contact form (About > Contact page). Open to visitors who are not signed in.
-- Safe to run again. Messages are read in the daily summary email or the Supabase dashboard (Table editor > contact_messages).
create table if not exists public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 80),
  email      text not null check (email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$' and char_length(email) <= 120),
  topic      text not null check (topic in ('General','Partnership','Advertising','Careers','Support')),
  message    text not null check (char_length(message) between 10 and 2000),
  created_at timestamptz not null default now()
);
alter table public.contact_messages enable row level security;
drop policy if exists "anyone can send a message" on public.contact_messages;
create policy "anyone can send a message" on public.contact_messages for insert to anon, authenticated with check (true);
-- no select, update or delete policy: only you (dashboard / service role) can read messages.
revoke all on public.contact_messages from anon, authenticated;
grant insert (name, email, topic, message) on public.contact_messages to anon, authenticated;

-- Spam guard on the server: at most 3 messages per email address per hour, and 60 in total per hour.
create or replace function public.contact_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.contact_messages where lower(email) = lower(new.email) and created_at > now() - interval '1 hour') >= 3
     or (select count(*) from public.contact_messages where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'Too many messages. Try again later.' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.contact_limit() from public, anon, authenticated;
drop trigger if exists contact_limit_trg on public.contact_messages;
create trigger contact_limit_trg before insert on public.contact_messages for each row execute function public.contact_limit();
