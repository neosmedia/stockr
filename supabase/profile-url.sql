-- Run once in the Supabase SQL editor on an existing project. Adds profile_path (for example /u/tyler_ltd) that follows the username automatically.

-- Public profile address, kept in step with the username automatically (a generated column nobody can edit). Join it to your site address: https://stockr.ai + profile_path.
alter table public.profiles add column if not exists profile_path text generated always as (case when handle is null then null else '/u/' || lower(handle) end) stored;
