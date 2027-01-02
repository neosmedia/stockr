// Emails the owner a daily summary: new signups, ad requests and contact messages in the last 24 hours.
// Secrets (supabase secrets set ...): RESEND_API_KEY, NOTIFY_EMAIL, CRON_SECRET. SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided to functions automatically.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const esc = (s: string) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))

Deno.serve(async (req) => {
  // Only the scheduler (which knows CRON_SECRET) may trigger this.
  if (req.headers.get('x-cron-secret') !== Deno.env.get('CRON_SECRET')) return new Response('Forbidden', { status: 403 })

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString()

  const { data: users, error } = await db.from('profiles').select('handle,name,sid,onboarded,created_at').gte('created_at', since).order('created_at', { ascending: false })
  if (error) return new Response(error.message, { status: 500 })
  const { count: total } = await db.from('profiles').select('id', { count: 'exact', head: true })
  const { data: ads } = await db.from('ad_requests').select('*').gte('created_at', since)
  const { data: msgs } = await db.from('contact_messages').select('name,email,topic,message,created_at').gte('created_at', since).order('created_at', { ascending: false })

  const n = users?.length ?? 0
  const done = (users ?? []).filter(u => u.onboarded).length
  const rows = (users ?? []).map(u => `<tr><td>${esc(u.name || '(no name yet)')}</td><td>${u.handle ? '@' + esc(u.handle) : '-'}</td><td>${esc(u.sid)}</td><td>${u.onboarded ? 'Finished' : 'Not finished'}</td></tr>`).join('')
  const html = `<div style="font-family:system-ui,sans-serif;max-width:560px">
    <h2 style="margin:0 0 4px">Stocker daily summary</h2>
    <p style="color:#555;margin:0 0 16px">Last 24 hours</p>
    <p><b>${n}</b> new signup${n === 1 ? '' : 's'} (${done} finished onboarding). <b>${total ?? 0}</b> accounts in total.</p>
    ${n ? `<table cellpadding="6" style="border-collapse:collapse;width:100%;font-size:14px"><tr style="text-align:left;border-bottom:1px solid #ddd"><th>Name</th><th>Handle</th><th>Stocker ID</th><th>Status</th></tr>${rows}</table>` : ''}
    <p><b>${ads?.length ?? 0}</b> new advertising request${ads?.length === 1 ? '' : 's'}.</p>
    <p><b>${msgs?.length ?? 0}</b> new contact message${msgs?.length === 1 ? '' : 's'}.</p>
    ${(msgs ?? []).map(m => `<div style="border-top:1px solid #ddd;padding:10px 0;font-size:14px"><b>${esc(m.name)}</b> (${esc(m.email)}) &middot; ${esc(m.topic)}<br>${esc(m.message).replace(/\n/g, '<br>')}</div>`).join('')}
  </div>`

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: 'Stocker <onboarding@resend.dev>', to: [Deno.env.get('NOTIFY_EMAIL')], subject: `Stocker: ${n} new signup${n === 1 ? '' : 's'} today`, html }),
  })
  return new Response(r.ok ? 'sent' : await r.text(), { status: r.ok ? 200 : 502 })
})
