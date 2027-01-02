-- Stocker support: the feedback inbox now also holds support chats and bug reports from Sam.
-- Safe to run again. Run in the Supabase SQL editor.
alter table public.feedback add column if not exists transcript text check (char_length(transcript) <= 8000);
alter table public.feedback drop constraint if exists feedback_kind_check;
alter table public.feedback add constraint feedback_kind_check check (kind in ('idea','bug','other','support'));
alter table public.feedback add column if not exists status text not null default 'new' check (status in ('new','open','done'));
grant insert (kind, message, page, ua, transcript) on public.feedback to authenticated;
