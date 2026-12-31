# Universe: thousands of tickers

The app bundles about 100 hand-written companies (rich data: leaders, facts, targets). Everything else lives in Supabase and loads on demand.

How it works
1. `public.securities` holds every US ticker (symbol, name, exchange, kind, sector, market cap, logo). Search (the command bar and `@` mentions) queries it through `search_securities()`.
2. Open a ticker that is not bundled and the app calls the `company` edge function. It returns the profile, valuation, analyst rating and a fresh quote, caches the profile for 24 hours in `company_cache`, and enriches the `securities` row.
3. The page shows what is real (price, change, market cap, P/E, yield, 52-week range, analyst rating) and hides what we cannot source yet (financial statements, earnings, leaders, targets). The chart is illustrative and labelled.

## Set up (about 20 minutes)
1. Run `supabase/universe.sql` in the Supabase SQL editor.
2. `supabase secrets set FINNHUB_KEY=... SITE_URL=https://your-domain` (the same secrets as `quotes`), then `supabase functions deploy company`.
3. Seed the table from your own terminal (keys stay in your shell):
   ```
   FINNHUB_KEY=... SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=... \
   node scripts/seed-securities.mjs --profiles 500
   ```
   Step 1 loads about 20,000 tickers in a minute. `--profiles 500` adds market caps and logos for 500 companies (about 9 minutes on the free plan). Pass `--list sp500.txt` (one ticker per line) to profile those first.
4. Open the app, press the search shortcut and type `abnb` or `airbnb`.

The service role key is only for the seed script on your computer. It must never go in the app, in Vercel `VITE_` variables or in git.

## Limits
- Finnhub free: US stocks and ETFs, 60 calls a minute. The `company` function allows 40 provider calls a minute and answers 429 when busy; cached companies are free.
- Other exchanges, fundamentals (statements, earnings) and analyst targets need a paid provider. Add them behind the same function and fill in the `Financials`, `Forecast` and `Leadership` tabs for loaded companies.
- Anyone can read `securities`. It holds only public data.
