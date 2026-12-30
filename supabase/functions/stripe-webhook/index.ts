// Supabase Edge Function: Stripe -> database. Deploy with --no-verify-jwt (Stripe has no Supabase token);
// the Stripe signature is the authentication. Secrets: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET.
// Events to send: checkout.session.completed, customer.subscription.created/updated/deleted
import Stripe from 'https://esm.sh/stripe@16?target=denonext'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, { apiVersion: '2024-06-20' })
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const iso = (t?: number | null) => (t ? new Date(t * 1000).toISOString() : null)

async function save(sub: Stripe.Subscription) {
  const userId = sub.metadata?.user_id
  if (!userId) return   // not one of ours
  const { error } = await admin.from('subscriptions').upsert({
    user_id: userId, stripe_customer_id: String(sub.customer), stripe_subscription_id: sub.id, status: sub.status,
    plan: sub.metadata?.plan ?? null, trial_end: iso(sub.trial_end), current_period_end: iso(sub.current_period_end),
    cancel_at_period_end: sub.cancel_at_period_end, updated_at: new Date().toISOString(),
  })
  if (error) throw error
}

Deno.serve(async (req) => {
  const sig = req.headers.get('stripe-signature')
  if (!sig) return new Response('no signature', { status: 400 })
  let event: Stripe.Event
  try { event = await stripe.webhooks.constructEventAsync(await req.text(), sig, Deno.env.get('STRIPE_WEBHOOK_SECRET')!) }
  catch { return new Response('bad signature', { status: 400 }) }

  // idempotency: Stripe retries events
  const { error: dup } = await admin.from('stripe_events').insert({ id: event.id })
  if (dup) return new Response('already handled', { status: 200 })

  try {
    if (event.type.startsWith('customer.subscription.')) await save(event.data.object as Stripe.Subscription)
    if (event.type === 'checkout.session.completed') {
      const s = event.data.object as Stripe.Checkout.Session
      if (s.mode === 'payment' && s.metadata?.kind === 'ad') {   // one-off ad payment
        const { error } = await admin.from('ad_payments').insert({ session_id: s.id, user_id: s.metadata.user_id, pack: s.metadata.pack, company: s.metadata.company, symbol: s.metadata.symbol, amount_cents: s.amount_total, status: s.payment_status })
        if (error) throw error
      }
      if (s.subscription) await save(await stripe.subscriptions.retrieve(String(s.subscription)))
    }
  } catch (e) {
    console.error(e)
    await admin.from('stripe_events').delete().eq('id', event.id)   // let Stripe retry
    return new Response('error', { status: 500 })
  }
  return new Response('ok')
})
