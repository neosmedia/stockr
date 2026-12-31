// Supabase Edge Function: one company, loaded on demand.
// GET /functions/v1/company?symbol=ABNB  ->  { symbol, profile, metrics, rating, quote, cached }
// Profile, valuation and analyst rating are cached in public.company_cache for 24 hours; the quote is always fresh (30 s memory cache).
// Secrets: FINNHUB_KEY, SITE_URL. SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided to every edge function.
// Deploy:  supabase functions deploy company      (JWT verification stays ON; the app sends the anon key)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': Deno.env.get('SITE_URL') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
  'Content-Type': 'application/json',
}
const KEY = Deno.env.get('FINNHUB_KEY') ?? ''
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const DAY = 24 * 3600 * 1000
const fh = async (path: string) => {
  const r = await fetch(`https://finnhub.io/api/v1${path}${path.includes('?') ? '&' : '?'}token=${KEY}`)
  if (!r.ok) throw new Error(`finnhub ${r.status}`)
  return r.json()
}
// A simple guard so one visitor cannot burn the provider's quota: at most 40 provider calls a minute across this instance.
let win = Date.now(), used = 0
const budget = (n: number) => { if (Date.now() - win > 60000) { win = Date.now(); used = 0 } used += n; return used <= 40 }
const quoteCache = new Map<string, { at: number; q: { p: number; c: number; t: number } | null }>()

const exch = (s: string) => /NASDAQ/i.test(s) ? 'NASDAQ' : /NEW YORK|NYSE|ARCA|AMEX/i.test(s) ? 'NYSE' : 'US'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (!KEY) return new Response(JSON.stringify({ error: 'FINNHUB_KEY is not set' }), { status: 503, headers: cors })
  const symbol = (new URL(req.url).searchParams.get('symbol') ?? '').toUpperCase().trim()
  if (!/^[A-Z]{1,6}(\.[A-Z])?$/.test(symbol)) return new Response(JSON.stringify({ error: 'bad symbol' }), { status: 400, headers: cors })

  // 1. profile, metrics, rating from cache or provider
  let base: any = null, cached = false
  const { data: row } = await db.from('company_cache').select('data,fetched_at').eq('sym', symbol).maybeSingle()
  if (row && Date.now() - new Date(row.fetched_at).getTime() < DAY) { base = row.data; cached = true }
  if (!base) {
    if (!budget(3)) return new Response(JSON.stringify({ error: 'busy, try again shortly' }), { status: 429, headers: cors })
    const [p, m, rec] = await Promise.all([
      fh(`/stock/profile2?symbol=${symbol}`),
      fh(`/stock/metric?symbol=${symbol}&metric=all`).catch(() => ({})),
      fh(`/stock/recommendation?symbol=${symbol}`).catch(() => []),
    ])
    if (!p || !p.name) return new Response(JSON.stringify({ error: 'not found' }), { status: 404, headers: cors })
    const mm = m?.metric ?? {}, r0 = Array.isArray(rec) && rec[0] ? rec[0] : null
    base = {
      profile: {
        name: p.name, ex: exch(p.exchange ?? ''), sector: p.finnhubIndustry ?? null, industry: p.finnhubIndustry ?? null,
        country: p.country ?? null, website: p.weburl ?? null, logo: p.logo ?? null, ipo: p.ipo ?? null,
        mcap: p.marketCapitalization ? +(p.marketCapitalization / 1000).toFixed(2) : null,   // provider gives US$ millions
      },
      metrics: {
        pe: mm.peTTM ?? mm.peBasicExclExtraTTM ?? null, div: mm.dividendYieldIndicatedAnnual ?? null,
        beta: mm.beta ?? null, hi52: mm['52WeekHigh'] ?? null, lo52: mm['52WeekLow'] ?? null,
      },
      rating: r0 ? { buy: (r0.strongBuy ?? 0) + (r0.buy ?? 0), hold: r0.hold ?? 0, sell: (r0.sell ?? 0) + (r0.strongSell ?? 0), period: r0.period } : null,
    }
    await db.from('company_cache').upsert({ sym: symbol, data: base, fetched_at: new Date().toISOString() })
    // Enrich the search table so this company ranks properly next time.
    await db.from('securities').upsert({
      sym: symbol, name: base.profile.name, ex: base.profile.ex, sector: base.profile.sector, industry: base.profile.industry,
      country: base.profile.country, website: base.profile.website, logo: base.profile.logo, mcap: base.profile.mcap,
      ipo: base.profile.ipo || null, profiled_at: new Date().toISOString(),
    }, { onConflict: 'sym' })
  }

  // 2. a fresh quote
  let q = quoteCache.get(symbol)
  if (!q || Date.now() - q.at > 30000) {
    let v = null
    if (budget(1)) { try { const j = await fh(`/quote?symbol=${symbol}`); if (j && j.c > 0) v = { p: j.c, c: typeof j.dp === 'number' ? j.dp : 0, t: j.t ?? 0 } } catch { /* leave null */ } }
    q = { at: Date.now(), q: v }; quoteCache.set(symbol, q)
  }
  return new Response(JSON.stringify({ symbol, ...base, quote: q.q, cached }), { headers: cors })
})
