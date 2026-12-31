// Writes public/quotes-snapshot.json with the latest price and daily change for every US-listed symbol in the app.
// The app loads this file on start, so even without the live function every page shows real prices.
// Run:  FINNHUB_KEY=your_key node scripts/quotes-snapshot.mjs     (Node 18 or newer, no packages)
// Then commit public/quotes-snapshot.json. Run it again after each close, or on a schedule (a GitHub Action works).
import { readFileSync, writeFileSync } from 'node:fs'

const KEY = process.env.FINNHUB_KEY
if (!KEY) { console.error('Set FINNHUB_KEY first (never commit it).'); process.exit(1) }
const src = readFileSync(new URL('../src/data/data.js', import.meta.url), 'utf8')
const syms = [...src.matchAll(/^\['([A-Z.]{1,6})','[^']*(?:\\'[^']*)*','(?:NASDAQ|NYSE)','USD'/gm)].map((m) => m[1])
console.log(`${syms.length} symbols`)
const quotes = {}
for (const s of syms) {
  try {
    const r = await fetch(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(s)}&token=${KEY}`)
    const j = await r.json()
    if (j && j.c > 0) quotes[s] = { p: j.c, c: typeof j.dp === 'number' ? +j.dp.toFixed(2) : 0 }
    else console.warn('no quote for', s)
  } catch (e) { console.warn('failed', s, e.message) }
  await new Promise((r) => setTimeout(r, 1100))    // stay under 60 calls a minute on the free plan
}
const asof = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
writeFileSync(new URL('../public/quotes-snapshot.json', import.meta.url), JSON.stringify({ asof, quotes }, null, 1))
console.log(`wrote ${Object.keys(quotes).length} quotes as of ${asof}`)
