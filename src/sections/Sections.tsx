import { Link } from 'react-router'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import GithubIcon from '../components/GithubIcon'
import { useReveal } from '../lib/useReveal'
import { GITHUB_URL, pilotSteps, roadmap, status } from '../content/data'
import './sections.css'

/* ---------- Status ---------- */
export function Status() {
  const ref = useReveal<HTMLElement>()
  return (
    <section className="band paper" id="status" ref={ref} aria-labelledby="st-h">
      <div className="wrap">
        <div className="shead">
          <h2 id="st-h">{status.title}</h2>
          <p>{status.intro}</p>
        </div>
        <ul className="prose">
          {status.points.map((p) => <li key={p} className="reveal"><p>{p}</p></li>)}
        </ul>
      </div>
    </section>
  )
}

/* ---------- Roadmap ---------- */
export function Roadmap() {
  const ref = useReveal<HTMLElement>()
  return (
    <section className="band" id="roadmap" ref={ref} aria-labelledby="rm-h">
      <div className="wrap">
        <div className="shead">
          <h2 id="rm-h">From prototype to real GPUs and design-partner pilots.</h2>
          <p className="muted">Dates are plans, not commitments from anyone else.</p>
        </div>
        <ol className="road">
          {roadmap.map((m) => (
            <li key={m.title} className={`road-i road-${m.state} reveal`}>
              <span className="road-dot" aria-hidden="true" />
              <span className="road-when">{m.when} · <em>{m.state === 'done' ? 'done' : m.state === 'now' ? 'in progress' : 'next'}</em></span>
              <h3>{m.title}</h3>
              <p className="muted">{m.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/* ---------- Pilot band ---------- */
export function PilotBand() {
  const ref = useReveal<HTMLElement>()
  return (
    <section className="band slate-band" id="pilot" ref={ref} aria-labelledby="pb-h">
      <div className="wrap">
        <div className="shead">
          <h2 id="pb-h">Run ThermaCache on 2 to 8 of your GPUs for 14 days.</h2>
          <p className="muted">We are looking for a small number of design partners running vLLM or SGLang in production or staging.</p>
        </div>
        <ol className="steps">
          {pilotSteps.map((s, i) => (
            <li key={s.title} className="reveal"><span className="step-n">{i + 1}</span><h3>{s.title}</h3><p className="muted">{s.body}</p></li>
          ))}
        </ol>
        <div className="cta-row" style={{ marginTop: 32 }}>
          <Link to="/pilot" className="btn btn-primary">Request a pilot <ArrowRight aria-hidden="true" /></Link>
          <a className="btn btn-ghost" href={GITHUB_URL} target="_blank" rel="noreferrer"><GithubIcon /> View on GitHub <ArrowUpRight aria-hidden="true" /></a>
        </div>
      </div>
    </section>
  )
}

/* ---------- Founder ---------- */
export function Founder() {
  return (
    <section className="band founder" aria-labelledby="f-h">
      <div className="wrap founder-in">
        <h2 id="f-h" className="sr-only">Team</h2>
        <div className="founder-mono" aria-hidden="true">RS</div>
        <div>
          <p className="founder-name">Reyhan Singh</p>
          <p className="muted">Founder and Lead Architect. Designs and builds ThermaCache and runs its tests.</p>
          <a href={GITHUB_URL} target="_blank" rel="noreferrer">github.com/thermacache <ArrowUpRight aria-hidden="true" style={{ width: 16, height: 16, verticalAlign: '-3px' }} /></a>
        </div>
      </div>
    </section>
  )
}
