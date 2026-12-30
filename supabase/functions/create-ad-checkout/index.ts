// Supabase Edge Function: one-off $19.95 Stripe Checkout for an ad request. Secrets: STRIPE_SECRET_KEY, STRIPE_PRICE_AD, SITE_URL
import Stripe from 'https://esm.sh/stripe@16?target=denonext'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, { apiVersion: '2024-06-20' })
const cors = { 'Access-Control-Allow-Origin': Deno.env.get('SITE_URL')!, 'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info' }
const PACKS = ['featured', 'promoted', 'sponsored']

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const authed = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
  const { data: { user } } = await authed.auth.getUser()
  if (!user) return new Response(JSON.stringify({ error: 'not signed in' }), { status: 401, headers: cors })
  const { pack, company, symbol } = await req.json()
  if (!PACKS.includes(pack)) return new Response(JSON.stringify({ error: 'bad pack' }), { status: 400, headers: cors })
  const site = Deno.env.get('SITE_URL')!
  const session = await stripe.checkout.sessions.create({
    mode: 'payment', customer_email: user.email, client_reference_id: user.id,
    line_items: [{ price: Deno.env.get('STRIPE_PRICE_AD')!, quantity: 1 }],   // price is fixed server-side: $19.95
    metadata: { kind: 'ad', user_id: user.id, pack, company: String(company ?? '').slice(0, 100), symbol: String(symbol ?? '').slice(0, 8) },
    success_url: `${site}/?ad=paid`, cancel_url: `${site}/?ad=cancel`,
  })
  return new Response(JSON.stringify({ url: session.url }), { headers: { ...cors, 'Content-Type': 'application/json' } })
})
