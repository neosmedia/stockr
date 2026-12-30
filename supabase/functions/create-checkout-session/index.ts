// Supabase Edge Function: starts a Stripe Checkout session for the signed-in user.
// Secrets (supabase secrets set ...): STRIPE_SECRET_KEY, STRIPE_PRICE_MONTHLY, STRIPE_PRICE_ANNUAL, SITE_URL
import Stripe from 'https://esm.sh/stripe@16?target=denonext'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, { apiVersion: '2024-06-20' })
const cors = { 'Access-Control-Allow-Origin': Deno.env.get('SITE_URL')!, 'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info' }
const PRICES: Record<string, string> = { monthly: Deno.env.get('STRIPE_PRICE_MONTHLY')!, annual: Deno.env.get('STRIPE_PRICE_ANNUAL')! }  // prices are chosen server-side, never by the client

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const authed = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
    const { data: { user } } = await authed.auth.getUser()
    if (!user) return new Response(JSON.stringify({ error: 'not signed in' }), { status: 401, headers: cors })
    const { plan } = await req.json()
    const price = PRICES[plan]
    if (!price) return new Response(JSON.stringify({ error: 'bad plan' }), { status: 400, headers: cors })

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)   // service role lives only here, on the server
    const { data: sub } = await admin.from('subscriptions').select('stripe_customer_id,status').eq('user_id', user.id).maybeSingle()
    if (sub && ['trialing', 'active'].includes(sub.status)) return new Response(JSON.stringify({ error: 'already subscribed' }), { status: 409, headers: cors })
    let customer = sub?.stripe_customer_id
    if (!customer) customer = (await stripe.customers.create({ email: user.email, metadata: { user_id: user.id } })).id

    const site = Deno.env.get('SITE_URL')!
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription', customer, line_items: [{ price, quantity: 1 }],
      subscription_data: { trial_period_days: 14, metadata: { user_id: user.id, plan } },
      client_reference_id: user.id, allow_promotion_codes: true,
      success_url: `${site}/?checkout=success`, cancel_url: `${site}/?checkout=cancel`,
    })
    return new Response(JSON.stringify({ url: session.url }), { headers: { ...cors, 'Content-Type': 'application/json' } })
  } catch (e) {
    console.error(e)
    return new Response(JSON.stringify({ error: 'checkout failed' }), { status: 500, headers: cors })
  }
})
