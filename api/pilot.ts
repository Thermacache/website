// Vercel Function: POST /api/pilot
// Validates a pilot enquiry, optionally stores it in Supabase, and emails it via Resend.
// Configuration lives in server-side environment variables (see .env.example). Nothing here ships to the browser.

type Body = { name?: string; email?: string; company?: string; gpus?: string; stack?: string; notes?: string; website?: string }

const hits = new Map<string, number[]>() // best-effort per-instance rate limit
const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })
const clean = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max)
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export async function POST(req: Request): Promise<Response> {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  const now = Date.now()
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60_000)
  if (recent.length >= 5) return json(429, { ok: false, error: 'Too many requests.' })
  hits.set(ip, [...recent, now])

  let body: Body
  try { body = await req.json() } catch { return json(400, { ok: false, error: 'Invalid request.' }) }

  // Honeypot: bots fill the hidden field. Pretend success so they do not retry.
  if (clean(body.website, 200)) return json(200, { ok: true })

  const d = {
    name: clean(body.name, 120),
    email: clean(body.email, 200),
    company: clean(body.company, 160),
    gpus: clean(body.gpus, 40),
    stack: clean(body.stack, 60),
    notes: String(body.notes ?? '').trim().slice(0, 2000),
  }
  if (d.name.length < 2 || d.company.length < 2 || !d.gpus || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email))
    return json(400, { ok: false, error: 'Please check the highlighted fields and try again.' })

  const { RESEND_API_KEY, PILOT_NOTIFY_EMAIL, PILOT_FROM_EMAIL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
  if (!RESEND_API_KEY || !PILOT_NOTIFY_EMAIL) return json(503, { ok: false, error: 'Enquiry service not configured.' })

  let stored = false
  if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
    const r = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/pilot_requests`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(d),
    }).catch(() => null)
    stored = !!r?.ok
    if (!stored) console.error('pilot: supabase insert failed', r?.status)
  }

  const rows = [
    ['Name', d.name], ['Email', d.email], ['Company', d.company], ['GPUs', d.gpus], ['Stack', d.stack || '—'], ['Notes', d.notes || '—'],
  ]
  const html = `<h2>New ThermaCache pilot request</h2><table cellpadding="6">${rows
    .map(([k, v]) => `<tr><td><b>${k}</b></td><td>${esc(v).replace(/\n/g, '<br>')}</td></tr>`)
    .join('')}</table><p style="color:#666">Stored in database: ${stored ? 'yes' : 'no'}</p>`
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n')

  const sent = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: PILOT_FROM_EMAIL || 'ThermaCache <onboarding@resend.dev>',
      to: [PILOT_NOTIFY_EMAIL],
      reply_to: d.email,
      subject: `Pilot request: ${d.company} (${d.gpus} GPUs)`,
      html,
      text,
    }),
  }).catch(() => null)

  if (!sent?.ok) {
    console.error('pilot: email failed', sent?.status, await sent?.text().catch(() => ''))
    // If the enquiry was stored, it is not lost; still tell the visitor the truth.
    return stored
      ? json(200, { ok: true, note: 'stored' })
      : json(502, { ok: false, error: 'We could not deliver your request just now. Your answers are saved in this browser; please try again shortly.' })
  }
  return json(200, { ok: true })
}

export function GET() {
  return json(405, { ok: false, error: 'Use POST.' })
}
