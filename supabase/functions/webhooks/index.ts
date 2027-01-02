// Delivers league, gem, streak and reload events to webhook endpoints.
// Run it from a Supabase cron job every minute (see SETUP-FLAGS.md). Only the scheduler may call it.
// Secrets: CRON_SECRET. SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided to functions automatically.
// Each delivery is a POST with JSON and these headers:
//   x-stocker-event: league.promoted
//   x-stocker-delivery: <outbox id>
//   x-stocker-signature: t=<unix seconds>,v1=<hex HMAC SHA-256 of "<t>.<raw body>" using the endpoint secret>
// Receivers should check the signature and reject timestamps older than 5 minutes.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const MAX_ATTEMPTS = 8

async function sign(secret: string, text: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text))
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('')
}

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== Deno.env.get('CRON_SECRET')) return new Response('Forbidden', { status: 403 })
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: batch, error } = await db.rpc('claim_outbox', { n: 25 })
  if (error) return new Response(error.message, { status: 500 })

  let sent = 0, failed = 0
  for (const row of batch ?? []) {
    const body = JSON.stringify(row.payload)
    const t = Math.floor(Date.now() / 1000)
    let ok = false, err = ''
    try {
      const sig = await sign(row.secret, `${t}.${body}`)
      const r = await fetch(row.url, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5000),
        headers: { 'content-type': 'application/json', 'x-stocker-event': row.event, 'x-stocker-delivery': String(row.id), 'x-stocker-signature': `t=${t},v1=${sig}` },
        body,
      })
      ok = r.ok
      if (!ok) err = `HTTP ${r.status}`
    } catch (e) { err = String((e as Error).message ?? e).slice(0, 200) }

    if (ok) {
      sent++
      await db.from('webhook_outbox').update({ status: 'sent', sent_at: new Date().toISOString(), last_error: null }).eq('id', row.id)
    } else {
      failed++
      // claim_outbox already counted this attempt and leased the row for 5 minutes. Back off: 5m, 10m, 20m ... up to 6 hours, then give up.
      const wait = Math.min(6 * 60, 5 * 2 ** (row.attempts - 1))
      await db.from('webhook_outbox').update({
        status: row.attempts >= MAX_ATTEMPTS ? 'failed' : 'pending',
        next_attempt_at: new Date(Date.now() + wait * 60000).toISOString(), last_error: err,
      }).eq('id', row.id)
    }
  }
  return Response.json({ sent, failed })
})
