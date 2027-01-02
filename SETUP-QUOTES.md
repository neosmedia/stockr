# Live quotes

Stocker shows prices from three sources, best first:

1. **Live**: the `quotes` Supabase edge function calls Finnhub with a server-side key. The app polls it every 20 seconds for the open company, your watchlist and favourites, then the largest US names (40 symbols at most). The footer reads "Live US quotes, updated hh:mm:ss".
2. **Snapshot**: `public/quotes-snapshot.json`, written by `scripts/quotes-snapshot.mjs`. Loaded once on start. The footer reads "Prices from snapshot of <date>".
3. **Sample data**: the illustrative prices in the code. The footer reads "Illustrative data".

Only price, daily change and market cap (scaled with price) are replaced. Charts, financials, earnings and targets stay illustrative, and the page notes say so.

## Set up live quotes

1. Create a free key at https://finnhub.io (US stocks and ETFs, real-time, 60 calls a minute).
2. `supabase secrets set FINNHUB_KEY=... SITE_URL=https://your-domain QUOTE_TTL_SECONDS=30`
3. `supabase functions deploy quotes`
4. Make sure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set in Vercel (already needed for sign-in).
5. Open the app. The footer should switch to "Live US quotes". If it does not, open the Network tab and look at the `quotes` call: 503 means the secret is missing, 401 means the anon key is wrong.

The key never goes in a `VITE_` variable or in the browser.

## Refresh the snapshot

```
FINNHUB_KEY=... node scripts/quotes-snapshot.mjs
git add public/quotes-snapshot.json && git commit -m "Refresh quotes" && git push
```

It takes about two minutes for 130 symbols on the free plan.

## Limits and next steps

- The free plan allows 60 calls a minute and the function makes one call per symbol, so it caches each symbol for 30 seconds and the app asks for 40 at most. Many users share one cache per function instance. For real traffic use a paid plan or a provider with a batch endpoint (Polygon snapshot, Twelve Data batch, Alpaca) and change `fetchOne()`.
- Free Finnhub quotes cover US-listed stocks and ETFs only. Non-US exchanges (DAX, Nikkei and so on) need another provider.
- Licensing: displaying real-time exchange data to the public may require a market data agreement. Check your provider's terms before launch.
- Indices (S&P 500, Dow, Nasdaq) in the ticker bar are still illustrative.
