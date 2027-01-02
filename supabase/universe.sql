-- Stocker universe: every ticker the app can open, searched from the database instead of bundled in the code.
-- Run once in the Supabase SQL editor. Safe to run again.
create extension if not exists pg_trgm with schema extensions;

create table if not exists public.securities (
  sym         text primary key check (sym ~ '^[A-Z]{1,6}(\.[A-Z])?$'),
  name        text not null,
  ex          text not null default 'US',      -- NASDAQ, NYSE or US (other US venue)
  kind        text not null default 'stock' check (kind in ('stock','etf','adr')),
  ccy         text not null default 'USD',
  sector      text,
  industry    text,
  country     text,
  website     text,
  logo        text,
  mcap        numeric,                         -- US$ billions, null until profiled
  ipo         date,
  profiled_at timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists securities_mcap_idx on public.securities (mcap desc nulls last);
create index if not exists securities_sym_prefix_idx on public.securities (sym text_pattern_ops);
create index if not exists securities_name_trgm_idx on public.securities using gin (name extensions.gin_trgm_ops);

-- Public read, no client writes. The seed script and the company function use the service role, which bypasses RLS.
alter table public.securities enable row level security;
drop policy if exists "securities are readable" on public.securities;
create policy "securities are readable" on public.securities for select to anon, authenticated using (true);
-- Newer Supabase projects do not grant API roles on new tables. Grant them explicitly.
grant select on public.securities to anon, authenticated;
grant select, insert, update, delete on public.securities to service_role;

-- Ranked search: exact ticker, then ticker prefix, then name match, larger companies first.
drop function if exists public.search_securities(text,int);
create or replace function public.search_securities(q text, lim int default 8)
returns setof public.securities
language sql stable
as $$
  select * from public.securities
  where length(trim(q)) > 0
    and (sym ilike replace(replace(trim(q), '%', ''), '_', '') || '%'
      or name ilike '%' || replace(replace(trim(q), '%', ''), '_', '') || '%')
  order by (upper(sym) = upper(trim(q))) desc,
           (sym ilike replace(replace(trim(q), '%', ''), '_', '') || '%') desc,
           mcap desc nulls last, sym
  limit least(greatest(lim, 1), 20)
$$;
grant execute on function public.search_securities(text, int) to anon, authenticated;

-- Server-side cache for the company function (profile, valuation, analyst rating). No client access at all.
create table if not exists public.company_cache (
  sym        text primary key,
  data       jsonb not null,
  fetched_at timestamptz not null default now()
);
alter table public.company_cache enable row level security;
grant select, insert, update, delete on public.company_cache to service_role;
