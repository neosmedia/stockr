// Supabase Edge Function: opens the Stripe Customer Portal (change plan, update card, cancel).
import Stripe from 'https://esm.sh/stripe@16?target=denonext'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, { apiVersion: '2024-06-20' })
const cors = { 'Access-Control-Allow-Origin': Deno.env.get('SITE_URL')!, 'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info' }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const authed = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
  const { data: { user } } = await authed.auth.getUser()
  if (!user) return new Response(JSON.stringify({ error: 'not signed in' }), { status: 401, headers: cors })
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: sub } = await admin.from('subscriptions').select('stripe_customer_id').eq('user_id', user.id).maybeSingle()
  if (!sub) return new Response(JSON.stringify({ error: 'no subscription' }), { status: 404, headers: cors })
  const s = await stripe.billingPortal.sessions.create({ customer: sub.stripe_customer_id, return_url: `${Deno.env.get('SITE_URL')}/` })
  return new Response(JSON.stringify({ url: s.url }), { headers: { ...cors, 'Content-Type': 'application/json' } })
})
