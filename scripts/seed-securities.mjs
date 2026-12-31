// Fills public.securities from Finnhub's free US symbol list, then optionally adds profiles (market cap, sector, logo) so search ranks well.
// Needs Node 18+, no packages. Keys come from your shell only; never commit them.
//   FINNHUB_KEY=...  SUPABASE_URL=https://xxxx.supabase.co  SUPABASE_SERVICE_ROLE_KEY=...  node scripts/seed-securities.mjs [--profiles 500] [--list top.txt]
// Step 1 (always): upserts every US common stock, ADR and ETF: about 20,000 rows, takes a minute.
// Step 2 (--profiles N): fetches N company profiles at 1 per 1.1 seconds (free plan is 60 a minute).
//   Order: symbols in --list first (one ticker per line, for example the S&P 500), then the app's own symbols, then the rest.
//   Companies nobody has profiled are profiled on demand the first time someone opens them, so this step is optional.
import { readFileSync, existsSync } from 'node:fs'

const { FINNHUB_KEY: FH, SUPABASE_URL: SB, SUPABASE_SERVICE_ROLE_KEY: SK } = process.env
if (!FH || !SB || !SK) { console.error('Set FINNHUB_KEY, SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your shell.'); process.exit(1) }
const arg = (n) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : null }
const nProfiles = Number(arg('--profiles') || 0), listFile = arg('--list')
const sbh = { apikey: SK, Authorization: 'Bearer ' + SK, 'Content-Type': 'application/json' }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const KEEP = new Set(['ETF', 'ETN', 'ADR', 'USA', 'US', 'AI', 'REIT', 'NV', 'SA', 'AG', 'PLC', 'LLC', 'LP', 'II', 'III', 'IV', 'SPDR', 'ARK'])
const title = (s) => s.split(/\s+/).map((w) => KEEP.has(w) ? w : w === 'ISHARES' ? 'iShares' : w.toLowerCase().replace(/(^|[&\/(-])([a-z])/g, (m, a, b) => a + b.toUpperCase())).join(' ')
const MIC = { XNAS: 'NASDAQ', XNYS: 'NYSE', ARCX: 'NYSE', XASE: 'NYSE', BATS: 'US' }

async function upsert(rows) {
  for (let i = 0; i < rows.length; i += 1000) {
    const r = await fetch(`${SB}/rest/v1/securities?on_conflict=sym`, { method: 'POST', headers: { ...sbh, Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows.slice(i, i + 1000)) })
    if (!r.ok) throw new Error('upsert failed: ' + r.status + ' ' + (await r.text()).slice(0, 300))
    process.stdout.write(`\r${Math.min(i + 1000, rows.length)} / ${rows.length}`)
  }
  process.stdout.write('\n')
}

// Step 1
const list = await (await fetch(`https://finnhub.io/api/v1/stock/symbol?exchange=US&token=${FH}`)).json()
if (!Array.isArray(list)) { console.error('Unexpected answer from Finnhub:', JSON.stringify(list).slice(0, 200)); process.exit(1) }
const seen = new Set(), rows = []
for (const x of list) {
  const sym = x.symbol, ex = MIC[x.mic]
  if (!ex || !/^[A-Z]{1,5}(\.[A-Z])?$/.test(sym) || seen.has(sym)) continue
  const kind = x.type === 'ETP' ? 'etf' : x.type === 'ADR' ? 'adr' : /Common Stock|REIT/.test(x.type) ? 'stock' : null
  if (!kind || !x.description) continue
  seen.add(sym); rows.push({ sym, name: title(x.description), ex, kind })
}
console.log(`${rows.length} US securities`)
await upsert(rows)

// Step 2
if (nProfiles > 0) {
  const first = []
  if (listFile && existsSync(listFile)) first.push(...readFileSync(listFile, 'utf8').split(/\s+/).map((s) => s.trim().toUpperCase()).filter(Boolean))
  const app = new URL('../src/data/data.js', import.meta.url)
  if (existsSync(app)) first.push(...[...readFileSync(app, 'utf8').matchAll(/^\['([A-Z.]{1,6})',/gm)].map((m) => m[1]))
  const order = [...new Set([...first, ...rows.map((r) => r.sym)])].filter((s) => seen.has(s)).slice(0, nProfiles)
  console.log(`profiling ${order.length} companies, about ${Math.ceil(order.length * 1.1 / 60)} minutes`)
  let ok = 0
  for (const sym of order) {
    try {
      const p = await (await fetch(`https://finnhub.io/api/v1/stock/profile2?symbol=${encodeURIComponent(sym)}&token=${FH}`)).json()
      if (p && p.name) {
        await upsert([{
          sym, sector: p.finnhubIndustry || null, industry: p.finnhubIndustry || null, country: p.country || null, website: p.weburl || null, logo: p.logo || null,
          mcap: p.marketCapitalization ? +(p.marketCapitalization / 1000).toFixed(2) : null, ipo: p.ipo || null, profiled_at: new Date().toISOString(),
        }].map((r) => ({ ...r, name: p.name })))
        ok++
      }
    } catch (e) { console.warn('\nfailed', sym, e.message) }
    await sleep(1100)
  }
  console.log(`profiled ${ok}`)
}
console.log('done')
