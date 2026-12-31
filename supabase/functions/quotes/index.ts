// Supabase Edge Function: live US stock and ETF quotes. The data provider key stays on the server.
// Secrets: FINNHUB_KEY (https://finnhub.io, free tier is real-time for US stocks, 60 calls a minute), SITE_URL,
//          QUOTE_TTL_SECONDS (cache lifetime, default 30).
// Deploy:  supabase functions deploy quotes      (JWT verification stays ON; the app sends the anon key)
// Call:    GET /functions/v1/quotes?symbols=AAPL,MSFT,SPY   ->  { asof, provider, quotes: { AAPL: { p, c, t } } }
//          p = last price, c = change today in percent, t = unix time of the trade.
// To use another provider (Polygon, Twelve Data, Alpaca) replace fetchOne() or fetchMany() only; the response shape is the contract.
const cors = {
  'Access-Control-Allow-Origin': Deno.env.get('SITE_URL') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
  'Content-Type': 'application/json',
}
const KEY = Deno.env.get('FINNHUB_KEY') ?? ''
const TTL = (Number(Deno.env.get('QUOTE_TTL_SECONDS')) || 30) * 1000
const MAX = 60
type Q = { p: number; c: number; t: number }
const cache = new Map<string, { at: number; q: Q | null }>()

// Stockr writes BRK.B; Finnhub also uses BRK.B. Add a map here if a provider spells a ticker differently.
const alias: Record<string, string> = {}

async function fetchOne(sym: string): Promise<Q | null> {
  const r = await fetch(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(alias[sym] ?? sym)}&token=${KEY}`)
  if (!r.ok) return null
  const j = await r.json()
  if (!(j && j.c > 0)) return null            // c = current price, dp = percent change, t = time
  return { p: j.c, c: typeof j.dp === 'number' ? j.dp : 0, t: j.t ?? 0 }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (!KEY) return new Response(JSON.stringify({ error: 'FINNHUB_KEY is not set' }), { status: 503, headers: cors })
  const url = new URL(req.url)
  const syms = [...new Set((url.searchParams.get('symbols') ?? '').toUpperCase().split(',').map((s) => s.trim()))]
    .filter((s) => /^[A-Z]{1,6}(\.[A-Z])?$/.test(s)).slice(0, MAX)
  if (!syms.length) return new Response(JSON.stringify({ error: 'symbols required' }), { status: 400, headers: cors })

  const now = Date.now()
  const stale = syms.filter((s) => !cache.has(s) || now - cache.get(s)!.at > TTL)
  // Small batches keep us under the provider's per-second limit.
  for (let i = 0; i < stale.length; i += 10) {
    await Promise.all(stale.slice(i, i + 10).map(async (s) => {
      try { cache.set(s, { at: Date.now(), q: await fetchOne(s) }) } catch { /* keep the old value */ }
    }))
  }
  const quotes: Record<string, Q> = {}
  for (const s of syms) { const hit = cache.get(s); if (hit?.q) quotes[s] = hit.q }
  return new Response(JSON.stringify({ asof: new Date().toISOString(), provider: 'finnhub', quotes }), { headers: cors })
})
