import { useId, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, ArrowUpRight, Cpu, Gauge, Radio } from 'lucide-react'
import Ev from '../components/Ev'
import GithubIcon from '../components/GithubIcon'
import { useReveal } from '../lib/useReveal'
import { runLab, type LabPolicy } from '../lib/lab'
import { benchmarks, economics, GITHUB_URL, hardwareNote, headlines, limitations, pilotSteps, roadmap } from '../content/data'
import './sections.css'

const lerp = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`
const SL = [45, 66, 99], ST = [142, 163, 199], ET = [226, 102, 74], EM = [200, 75, 49]
const rampCss = (h: number) => (h < 0.5 ? lerp(SL, ST, h * 2) : h < 0.75 ? lerp(ST, ET, (h - 0.5) * 4) : lerp(ET, EM, (h - 0.75) * 4))
const usd = (n: number, d = 2) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })

/* ---------- Architecture ---------- */
const terms = [
  { k: 'cache', sign: '+', w: 'w_cache', v: 'CacheHit', body: 'Prefix match from epoch-versioned Cuckoo filters streamed by each worker. Deletions are supported, so evicted blocks stop attracting traffic.' },
  { k: 'queue', sign: '−', w: 'w_queue', v: 'QueueDepth', body: 'Active requests waiting on the node, from the telemetry table.' },
  { k: 'power', sign: '−', w: 'w_power', v: 'PowerPenalty', body: 'Applied when GPU junction temperature passes a safe threshold (70°C) or power draw nears its limit.' },
  { k: 'mem', sign: '−', w: 'w_mem', v: 'VRAMPressure', body: 'Allocated over total VRAM, so near-full GPUs are avoided before they evict or run out of memory.' },
]

export function Architecture() {
  const [hot, setHot] = useState<string | null>('cache')
  const ref = useReveal<HTMLElement>()
  const active = terms.find((t) => t.k === hot)
  return (
    <section className="band slate-band" id="architecture" ref={ref} aria-labelledby="arch-h">
      <div className="wrap">
        <div className="shead">
          <h2 id="arch-h">A fast path, a slow path, and one score that joins them.</h2>
          <p className="muted">The decoupled design separates microsecond dispatch from slower physical feedback, so the router never blocks on hardware.</p>
        </div>
        <div className="arch-cards">
          <article className="arch reveal">
            <Radio aria-hidden="true" />
            <h3>In-band fast path</h3>
            <p>Deterministic sub-token chunk fingerprints are matched against Cuckoo filter hints, with no BPE re-tokenisation and no global locks.</p>
            <p className="arch-meta">Routing overhead <b>under 150 µs</b> <Ev k="target" /></p>
          </article>
          <article className="arch reveal">
            <Gauge aria-hidden="true" />
            <h3>Out-of-band slow path</h3>
            <p>Node daemons push NVML/DCGM temperature, power and queue depth over UDP, gRPC or Prometheus into a lock-free table in the gateway.</p>
            <p className="arch-meta">Update interval <b>100 ms</b>, off the request path</p>
          </article>
          <article className="arch reveal">
            <Cpu aria-hidden="true" />
            <h3>Joint P2C scheduler</h3>
            <p>Two candidate workers are sampled per request and scored on cache, queue, heat and memory. A hysteresis filter with a deadband prevents route flapping.</p>
            <p className="arch-meta">Fallback below <b>20%</b> hit probability</p>
          </article>
        </div>

        <div className="formula reveal" role="group" aria-label="Joint routing score">
          <p className="formula-label muted">For worker n and model m</p>
          <div className="formula-eq" aria-describedby="term-help">
            <span className="f-lhs">Score<sub>n,m</sub> =</span>
            {terms.map((t, i) => (
              <button
                key={t.k}
                type="button"
                className={`f-term ${hot === t.k ? 'on' : ''} f-${t.k}`}
                onMouseEnter={() => setHot(t.k)}
                onFocus={() => setHot(t.k)}
                onClick={() => setHot(t.k)}
                aria-pressed={hot === t.k}
              >
                {i > 0 ? <span className="f-sign">{t.sign}</span> : null}
                <span className="f-w">w<sub>{t.w.split('_')[1]}</sub></span>·<span className="f-v">{t.v}</span>
              </button>
            ))}
          </div>
          <p id="term-help" className="formula-help" aria-live="polite">{active?.body}</p>
        </div>
        <p className="muted arch-more">Multi-model co-location adds CUDA MPS partitions, paged per-model memory bounds and immediate reclaim of finished KV blocks. <Link to="/technology">Read the technical detail</Link>.</p>
      </div>
    </section>
  )
}

/* ---------- Routing lab ---------- */
const policies: { k: LabPolicy; label: string }[] = [
  { k: 'cache', label: 'Cache only' },
  { k: 'spread', label: 'Even spread' },
  { k: 'thermacache', label: 'ThermaCache' },
]

export function RoutingLab() {
  const [policy, setPolicy] = useState<LabPolicy>('thermacache')
  const [skew, setSkew] = useState(85)
  const [rate, setRate] = useState(90)
  const res = useMemo(() => runLab(policy, skew / 100, rate / 100), [policy, skew, rate])
  const id = useId()
  const ref = useReveal<HTMLElement>()
  return (
    <section className="band" id="lab" ref={ref} aria-labelledby="lab-h">
      <div className="wrap">
        <div className="shead">
          <h2 id="lab-h">Try the trade-off yourself.</h2>
          <p className="muted">A toy model of eight GPUs that runs in your browser. Change the routing policy and the traffic, and watch where heat and cache hits go. It is for intuition only: not a benchmark, and its temperatures are illustrative.</p>
        </div>
        <div className="lab reveal">
          <div className="lab-controls">
            <fieldset>
              <legend>Routing policy</legend>
              <div className="seg">
                {policies.map((p) => (
                  <label key={p.k} className={policy === p.k ? 'on' : ''}>
                    <input type="radio" name={`${id}-pol`} value={p.k} checked={policy === p.k} onChange={() => setPolicy(p.k)} />
                    {p.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="range">
              <span>Prompt reuse (traffic skew) <b>{skew}%</b></span>
              <input type="range" min={0} max={100} step={5} value={skew} onChange={(e) => setSkew(+e.target.value)} />
              <small className="muted">Share of requests that repeat a few hot system prompts.</small>
            </label>
            <label className="range">
              <span>Load <b>{rate}%</b></span>
              <input type="range" min={20} max={100} step={5} value={rate} onChange={(e) => setRate(+e.target.value)} />
              <small className="muted">How busy the cluster is.</small>
            </label>
          </div>
          <div className="lab-view">
            <div className="lab-bars" role="img" aria-label={`Model temperatures by GPU: ${res.temps.map((t, i) => `GPU ${i + 1} ${t.toFixed(0)} degrees`).join(', ')}`}>
              <div className="lab-limit" style={{ bottom: `${((88 - 45) / 52) * 100}%` }}><span>throttle point</span></div>
              {res.temps.map((t, i) => {
                const h = Math.max(0, Math.min(1, (t - 50) / 45))
                return (
                  <div key={i} className="lab-col">
                    <div className="lab-bar" style={{ height: `${((t - 45) / 52) * 100}%`, ['--c' as string]: rampCss(h) }}>
                      <span>{t.toFixed(0)}°</span>
                    </div>
                    <small>GPU {i + 1}</small>
                    <em style={{ width: `${Math.round(res.share[i] * 100)}%` }} title="Share of requests" />
                  </div>
                )
              })}
            </div>
            <dl className="lab-stats">
              <div><dt>Cache hit rate</dt><dd>{Math.round(res.hitRate * 100)}%</dd></div>
              <div><dt>Hottest GPU</dt><dd className={res.peak > 88 ? 'warn' : ''}>{res.peak.toFixed(0)}°</dd></div>
              <div><dt>Time above throttle point</dt><dd className={res.throttle > 0.02 ? 'warn' : ''}>{Math.round(res.throttle * 100)}%</dd></div>
            </dl>
            <p className="lab-note muted">Toy model: 8 GPUs, a 3-prompt cache per GPU, simple heat and decay. Thin lines under each bar show its share of requests.</p>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- Evidence ---------- */
export function Evidence() {
  const ref = useReveal<HTMLElement>()
  return (
    <section className="band paper" id="evidence" ref={ref} aria-labelledby="ev-h">
      <div className="wrap">
        <div className="shead">
          <h2 id="ev-h">Early prototype results are promising. H100 validation is next.</h2>
          <p>{hardwareNote}</p>
        </div>
        <div className="kpis">
          {headlines.map((h) => (
            <article key={h.title} className="kpi reveal">
              <b className="kpi-v">{h.value}</b>
              <h3>{h.title}</h3>
              <p className="muted">{h.detail}</p>
              <Ev k={h.ev} />
            </article>
          ))}
        </div>
        <details className="bench">
          <summary>All benchmark runs <span className="muted">(5 suites)</span></summary>
          <div className="scroll-x">
            <table className="stack">
              <thead><tr><th>Suite</th><th>Setup</th><th>Cache hit rate</th><th>Latency</th><th>Peak temp</th><th>Stability</th><th>Type</th></tr></thead>
              <tbody>
                {benchmarks.map((b) => (
                  <tr key={b.suite}>
                    <td><b>{b.suite}</b></td>
                    <td data-label="Setup">{b.setup}</td>
                    <td data-label="Hit rate">{b.hit}</td>
                    <td data-label="Latency">{b.latency}</td>
                    <td data-label="Peak temp">{b.temp}</td>
                    <td data-label="Stability">{b.stability}</td>
                    <td data-label="Type"><Ev k={b.ev} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
    </section>
  )
}

/* ---------- Limitations ---------- */
export function Limitations() {
  const ref = useReveal<HTMLElement>()
  return (
    <section className="band" id="limits" ref={ref} aria-labelledby="lim-h">
      <div className="wrap">
        <div className="shead">
          <h2 id="lim-h">What the tests also showed, and what is changing.</h2>
          <p className="muted">We publish the weak spots next to the wins. Each one has a fix in progress in the core gateway.</p>
        </div>
        <ol className="limits">
          {limitations.map((l, i) => (
            <li key={i} className="reveal">
              <div><span className="lim-k muted">Found</span><p>{l.found}</p></div>
              <ArrowRight aria-hidden="true" className="lim-arrow" />
              <div><span className="lim-k muted">Fix</span><p>{l.fix}</p></div>
              <div className="lim-t"><span className="lim-k muted">Goal</span><p>{l.target} <Ev k="target" /></p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/* ---------- Economics ---------- */
export function Economics() {
  const e = economics
  const max = e.scenarios[e.scenarios.length - 1].t20
  const ref = useReveal<HTMLElement>()
  return (
    <section className="band paper" id="economics" ref={ref} aria-labelledby="eco-h">
      <div className="wrap">
        <div className="shead">
          <h2 id="eco-h">If the capacity target holds, each H100 creates about $3,045 of value a year.</h2>
          <p>Gain-share pricing ties the fee to the value created. Every figure in this section is modelled from one assumption that has not been measured yet.</p>
        </div>
        <div className="assume reveal" role="note">
          <Ev k="assumption" />
          <p><b>+40% effective serving capacity on existing H100s.</b> This is the input every number below depends on. No test has run on H100-class hardware yet; the Q1 2027 8×H100 run will confirm, revise or reject it. Value is also lower for traffic with little prompt-prefix reuse.</p>
        </div>

        <div className="eco-grid">
          <div className="eco-value reveal">
            <h3>Annual value per H100 <Ev k="modelled" /></h3>
            <b className="eco-big">{usd(e.annualValue)}</b>
            <div className="stackbar" role="img" aria-label="$3,000 annualised deferred GPU purchases plus $44.70 energy savings">
              <span style={{ flex: e.annualDeferral }} />
              <span className="en" style={{ flex: e.energy, minWidth: 4 }} />
            </div>
            <dl className="eco-dl">
              <div><dt>Deferred GPU purchases, spread over a 4-year life</dt><dd>{usd(e.annualDeferral)}</dd></div>
              <div><dt>Cooling and electricity savings</dt><dd>{usd(e.energy)}</dd></div>
            </dl>
            <p className="muted small">The deferral is a one-time {usd(e.oneTimeDeferral, 0)} per GPU (40% × $30,000) that the customer avoids spending; it is annualised here and never counted as a yearly saving.</p>
          </div>
          <div className="eco-tiers reveal">
            <h3>Pricing</h3>
            {e.tiers.map((t) => (
              <div className="tier" key={t.name}>
                <div><b>{t.name}</b><span className="muted">{t.note}</span></div>
                <div className="tier-p"><b>{usd(t.price)}</b><span className="muted">per GPU per year</span></div>
                <p className="muted small">Customer keeps {usd(t.keep)}, {t.roi} the fee.</p>
              </div>
            ))}
          </div>
        </div>

        <div className="scen reveal">
          <h3>Annual revenue across {(e.fleet / 1e6).toFixed(2)}M H100s at the top 100 AI companies and GPU clouds <Ev k="modelled" /></h3>
          <div className="scen-rows">
            {e.scenarios.map((s) => (
              <div className="scen-row" key={s.label}>
                <span>{s.label}<small className="muted">{s.gpus.toLocaleString('en-US')} GPUs</small></span>
                <div className="scen-bars">
                  <i style={{ width: `${(s.t10 / max) * 100}%` }}><b>${s.t10.toFixed(1)}M</b></i>
                  <i className="t20" style={{ width: `${(s.t20 / max) * 100}%` }}><b>${s.t20.toFixed(1)}M</b></i>
                </div>
              </div>
            ))}
          </div>
          <p className="muted small"><span className="key k10" /> 10% tier <span className="key k20" /> 20% tier. The ceiling at 100% adoption is ${e.ceiling.t10.toFixed(2)}B (10%) or ${e.ceiling.t20.toFixed(2)}B (20%) a year; it assumes every GPU adopts and is not a forecast.</p>
        </div>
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
          <h2 id="rm-h">From prototype to an open alpha and an 8×H100 run.</h2>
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
          <p className="muted">Founder and Lead Architect. Designs ThermaCache’s gateway, joint scheduler and telemetry pipeline, and leads the prototype and benchmark work shown on this page.</p>
          <a href={GITHUB_URL} target="_blank" rel="noreferrer">github.com/thermacache <ArrowUpRight aria-hidden="true" style={{ width: 16, height: 16, verticalAlign: '-3px' }} /></a>
        </div>
      </div>
    </section>
  )
}
