import { useEffect, useId, useState } from 'react'
import { CircleCheck, LoaderCircle, Send, TriangleAlert, WifiOff } from 'lucide-react'
import * as m from 'motion/react-m'
import { Link } from 'react-router'
import './form.css'

type Fields = { name: string; email: string; company: string; gpus: string; stack: string; notes: string; website: string }
const empty: Fields = { name: '', email: '', company: '', gpus: '', stack: '', notes: '', website: '' }
const KEY = 'tc-pilot-draft'
const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())

function validate(f: Fields) {
  const e: Partial<Record<keyof Fields, string>> = {}
  if (f.name.trim().length < 2) e.name = 'Enter your name.'
  if (!emailOk(f.email)) e.email = 'Enter a work email we can reply to, like name@company.com.'
  if (f.company.trim().length < 2) e.company = 'Enter your company or team.'
  if (!f.gpus) e.gpus = 'Choose roughly how many GPUs you run.'
  if (f.notes.length > 2000) e.notes = 'Keep this under 2,000 characters.'
  return e
}

export default function PilotForm() {
  const id = useId()
  const [f, setF] = useState<Fields>(() => {
    try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) || '{}'), website: '' } } catch { return empty }
  })
  const [touched, setTouched] = useState<Partial<Record<keyof Fields, boolean>>>({})
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [msg, setMsg] = useState('')
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))
  const errors = validate(f)

  useEffect(() => {
    const on = () => setOnline(navigator.onLine)
    window.addEventListener('online', on)
    window.addEventListener('offline', on)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', on) }
  }, [])

  useEffect(() => {
    if (state === 'sent') return
    try { const { website: _w, ...rest } = f; void _w; localStorage.setItem(KEY, JSON.stringify(rest)) } catch { /* storage unavailable */ }
  }, [f, state])

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setF((p) => ({ ...p, [k]: e.target.value }))
    if (state === 'error') setState('idle')
  }
  const blur = (k: keyof Fields) => () => setTouched((t) => ({ ...t, [k]: true }))
  const show = (k: keyof Fields) => (touched[k] ? errors[k] : undefined)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setTouched({ name: true, email: true, company: true, gpus: true, notes: true })
    if (Object.keys(errors).length) {
      const first = Object.keys(errors)[0]
      document.getElementById(`${id}-${first}`)?.focus()
      return
    }
    if (!navigator.onLine) { setOnline(false); return }
    setState('sending')
    try {
      const res = await fetch('/api/pilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(f),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.ok) {
        setState('sent')
        try { localStorage.removeItem(KEY) } catch { /* ignore */ }
        return
      }
      setState('error')
      setMsg(
        res.status === 503
          ? 'The enquiry service is not set up on this deployment yet, so nothing was sent. Your answers are saved in this browser; please try again later.'
          : res.status === 429
            ? 'Too many requests from this connection. Please wait a minute and try again.'
            : data.error || 'Something went wrong on our side and your request was not sent. Your answers are saved; please try again.',
      )
    } catch {
      setState('error')
      setMsg('We could not reach the server, so your request was not sent. Check your connection and try again; your answers are saved in this browser.')
    }
  }

  if (state === 'sent')
    return (
      <m.div className="form-card form-done" role="status" tabIndex={-1} ref={(el: HTMLDivElement | null) => el?.focus()} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35 }}>
        <CircleCheck aria-hidden="true" />
        <h2>Request received.</h2>
        <p className="muted">Thanks, {f.name.split(' ')[0]}. Your pilot request reached us and we will reply to {f.email} within a few working days.</p>
        <button className="btn btn-ghost" onClick={() => { setF(empty); setTouched({}); setState('idle') }}>Send another request</button>
      </m.div>
    )

  const field = (k: keyof Fields, label: string, el: React.ReactNode, hint?: string) => (
    <div className={`field ${show(k) ? 'field-err' : ''}`}>
      <label htmlFor={`${id}-${k}`}>{label}</label>
      {el}
      {show(k) ? <p className="err" id={`${id}-${k}-err`}>{show(k)}</p> : hint ? <p className="hint" id={`${id}-${k}-hint`}>{hint}</p> : null}
    </div>
  )
  const aria = (k: keyof Fields, hint = false) => ({
    id: `${id}-${k}`,
    'aria-invalid': !!show(k) || undefined,
    'aria-describedby': show(k) ? `${id}-${k}-err` : hint ? `${id}-${k}-hint` : undefined,
  })

  return (
    <form className="form-card" onSubmit={submit} noValidate aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>Request a pilot</h2>
      <p className="muted form-sub">This registers early-access interest; ThermaCache is still in development. Takes a minute, and we reply by email.</p>
      {field('name', 'Name', <input {...aria('name')} value={f.name} onChange={set('name')} onBlur={blur('name')} autoComplete="name" required />)}
      {field('email', 'Work email', <input {...aria('email')} type="email" inputMode="email" value={f.email} onChange={set('email')} onBlur={blur('email')} autoComplete="email" required />)}
      {field('company', 'Company or team', <input {...aria('company')} value={f.company} onChange={set('company')} onBlur={blur('company')} autoComplete="organization" required />)}
      <div className="field-row">
        {field('gpus', 'GPUs in your fleet', (
          <select {...aria('gpus')} value={f.gpus} onChange={set('gpus')} onBlur={blur('gpus')} required>
            <option value="">Choose</option>
            <option>Under 8</option><option>8–63</option><option>64–255</option><option>256–1,023</option><option>1,024 or more</option>
          </select>
        ))}
        {field('stack', 'Serving stack', (
          <select {...aria('stack')} value={f.stack} onChange={set('stack')}>
            <option value="">Choose (optional)</option>
            <option>vLLM</option><option>SGLang</option><option>TensorRT-LLM</option><option>Ollama</option><option>Other or mixed</option>
          </select>
        ))}
      </div>
      {field('notes', 'Anything we should know', <textarea {...aria('notes', true)} rows={4} value={f.notes} onChange={set('notes')} onBlur={blur('notes')} />, 'Optional. Throttling, latency spikes, traffic shape, timelines.')}
      <div className="hp" aria-hidden="true">
        <label htmlFor={`${id}-website`}>Website</label>
        <input id={`${id}-website`} tabIndex={-1} autoComplete="off" value={f.website} onChange={set('website')} />
      </div>
      {!online && <p className="form-alert" role="status"><WifiOff aria-hidden="true" /> You are offline. Your answers are saved in this browser; send them when you are back online.</p>}
      {state === 'error' && <p className="form-alert form-alert-err" role="alert"><TriangleAlert aria-hidden="true" /> {msg}</p>}
      <button className="btn btn-primary form-submit" type="submit" disabled={state === 'sending' || !online}>
        {state === 'sending' ? <><LoaderCircle className="spin" aria-hidden="true" /> Sending</> : <><Send aria-hidden="true" /> Send pilot request</>}
      </button>
      <p className="hint form-privacy">We use these details only to reply about a pilot. See our <Link to="/privacy">Privacy Policy</Link>.</p>
    </form>
  )
}
