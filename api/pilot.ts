// Vercel Function: POST /api/pilot
// Validates a pilot enquiry, optionally stores it in Supabase, and emails it via Resend.
// Configuration lives in server-side environment variables (see .env.example). Nothing here ships to the browser.

type Body = { name?: string; email?: string; company?: string; gpus?: string; stack?: string; notes?: string; website?: string }

// Best-effort per-instance rate limit. Serverless instances do not share memory, so this
// slows down abuse from one connection but is not a hard global limit.
const hits = new Map<string, number[]>()
const WINDOW_MS = 60_000
const MAX_PER_WINDOW = 5
const MAX_BODY_BYTES = 16 * 1024
// The form only offers these values; anything else is rejected.
const GPU_OPTIONS = new Set(['Under 8', '8–63', '64–255', '256–1,023', '1,024 or more'])
const STACK_OPTIONS = new Set(['', 'vLLM', 'SGLang', 'TensorRT-LLM', 'Ollama', 'Other or mixed'])
const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  })
const clean = (v: unknown, max: number) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max)
// Free text keeps line breaks and tabs but drops other control characters.
const cleanText = (v: unknown, max: number) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, max)
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

function clientIp(req: Request) {
  return req.headers.get('x-real-ip')?.trim() || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
}

function rateLimited(ip: string, now: number) {
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS)
  if (recent.length >= MAX_PER_WINDOW) { hits.set(ip, recent); return true }
  hits.set(ip, [...recent, now])
  // Keep memory bounded on a long-lived instance.
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k)
  return false
}

// Browsers always send Origin on cross-site POSTs; only accept the site's own origin.
function sameOrigin(req: Request) {
  const origin = req.headers.get('origin')
  if (!origin) return true
  try { return new URL(origin).host === (req.headers.get('x-forwarded-host') || req.headers.get('host')) } catch { return false }
}

export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return json(403, { ok: false, error: 'Forbidden.' })
  if (!(req.headers.get('content-type') || '').toLowerCase().startsWith('application/json'))
    return json(415, { ok: false, error: 'Invalid request.' })

  if (rateLimited(clientIp(req), Date.now())) return json(429, { ok: false, error: 'Too many requests.' })

  let body: Body
  try {
    const raw = await req.text()
    if (raw.length > MAX_BODY_BYTES) return json(413, { ok: false, error: 'Request too large.' })
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object')
    body = parsed as Body
  } catch { return json(400, { ok: false, error: 'Invalid request.' }) }

  // Honeypot: bots fill the hidden field. Pretend success so they do not retry.
  if (clean(body.website, 200)) return json(200, { ok: true })

  const d = {
    name: clean(body.name, 120),
    email: clean(body.email, 254),
    company: clean(body.company, 160),
    gpus: clean(body.gpus, 40),
    stack: clean(body.stack, 60),
    notes: cleanText(body.notes, 2000),
  }
  if (d.name.length < 2 || d.company.length < 2 || !GPU_OPTIONS.has(d.gpus) || !STACK_OPTIONS.has(d.stack) || !EMAIL_RE.test(d.email))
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
