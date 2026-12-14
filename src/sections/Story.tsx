import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import * as m from 'motion/react-m'
import ClusterSVG from '../scene/ClusterSVG'
import { createSim, chapterPolicies, heat, type Policy } from '../scene/sim'
import { deviceTier, hasWebGL, prefersReducedMotion } from '../lib/env'
import { runtimes } from '../content/data'
import './story.css'

const ClusterScene = lazy(() => import('../scene/ClusterScene'))

// Text is visible from the first frame (opacity starts above 0) so headline paint is never delayed.
const rise = (delay: number) => ({
  initial: { opacity: 0.001, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay, ease: [0.2, 0.7, 0.1, 1] as const },
})

const chapterNames: Record<Policy, string> = {
  arrival: 'Light traffic',
  concentrate: 'Cache-only routing',
  spread: 'Even spreading',
  decide: 'ThermaCache routing',
  telemetry: 'Telemetry loop',
}

function Readout({ sim, policy, reduced }: { sim: ReturnType<typeof createSim>; policy: Policy; reduced: boolean }) {
  const [, tick] = useState(0)
  useEffect(() => {
    if (reduced) return
    const id = setInterval(() => tick((n) => n + 1), 400)
    return () => clearInterval(id)
  }, [reduced])
  const d = sim.decision
  return (
    <div className="readout">
      <div className="readout-head">
        <span>{chapterNames[policy]}</span>
        <span className="muted">Illustrative scene, not measured data</span>
      </div>
      <ul className="chips" aria-label="GPU temperatures in the scene">
        {sim.gpus.map((g, i) => {
          const h = heat(g.temp)
          return (
            <li key={i} className={`chip ${h > 0.7 ? 'chip-hot' : ''}`} style={{ ['--h' as string]: h }}>
              <span>GPU {i + 1}</span>
              <b>{g.temp.toFixed(0)}°</b>
              <i aria-hidden="true" style={{ width: `${Math.round(h * 100)}%` }} />
            </li>
          )
        })}
      </ul>
      {(policy === 'decide' || policy === 'telemetry') && d && (
        <p className="decision" aria-live="off">
          Sampled GPU {d.cands[0] + 1} ({sim.gpus[d.cands[0]].temp.toFixed(0)}°) and GPU {d.cands[1] + 1} ({sim.gpus[d.cands[1]].temp.toFixed(0)}°). Sent to <b>GPU {d.chosen + 1}</b>
          {d.skipped != null ? `; GPU ${d.skipped + 1} skipped for heat.` : '.'}
        </p>
      )}
    </div>
  )
}

function Stage({ policy }: { policy: Policy }) {
  const sim = useMemo(() => createSim('arrival'), [])
  const [mode, setMode] = useState<'poster' | '3d' | 'svg'>('poster')
  const [ready, setReady] = useState(false)
  const [visible, setVisible] = useState(true)
  const [tier] = useState(() => (typeof window === 'undefined' ? 'low' : deviceTier()))
  const [reduced, setReduced] = useState(() => prefersReducedMotion())
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    const lost = () => setMode('svg')
    window.addEventListener('tc-webgl-lost', lost)
    // Load the 3D after first paint so the headline is never blocked by WebGL.
    const start = () => setMode(hasWebGL() ? '3d' : 'svg')
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: object) => number }).requestIdleCallback
    const id = ric ? ric(start, { timeout: 1200 }) : window.setTimeout(start, 400)
    return () => { mq.removeEventListener('change', on); window.removeEventListener('tc-webgl-lost', lost); if (!ric) clearTimeout(id) }
  }, [])

  useEffect(() => {
    const el = box.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '100px' })
    io.observe(el)
    const vis = () => setVisible(document.visibilityState === 'visible' && el.getBoundingClientRect().bottom > 0)
    document.addEventListener('visibilitychange', vis)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', vis) }
  }, [])

  return (
    <div className="stage" ref={box}>
      <div className="stage-view">
        <ClusterSVG policy={policy} className={`stage-svg ${mode === '3d' && ready ? 'stage-hide' : ''}`} />
        {mode === '3d' && (
          <Suspense fallback={null}>
            <div className={`stage-3d ${ready ? 'stage-in' : ''}`} ref={() => { if (!ready) requestAnimationFrame(() => setTimeout(() => setReady(true), 250)) }}>
              <ClusterScene sim={sim} policy={policy} reduced={reduced} tier={tier} active={visible} />
            </div>
          </Suspense>
        )}
      </div>
      {mode === '3d' ? <Readout sim={sim} policy={policy} reduced={reduced} /> : (
        <div className="readout"><div className="readout-head"><span>{chapterNames[policy]}</span><span className="muted">Illustrative drawing</span></div></div>
      )}
    </div>
  )
}

export default function Story() {
  const [chapter, setChapter] = useState(0)
  const refs = useRef<(HTMLElement | null)[]>([])

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setChapter(Number((e.target as HTMLElement).dataset.ch))
        })
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    refs.current.forEach((r) => r && io.observe(r))
    return () => io.disconnect()
  }, [])

  const reg = (i: number) => (el: HTMLElement | null) => { refs.current[i] = el }
  const policy = chapterPolicies[chapter]

  return (
    <div className="story">
      <div className="story-text">
        <section className="ch ch-hero" data-ch={0} ref={reg(0)} aria-labelledby="hero-title">
          <m.p className="kicker" {...rise(0)}>Layer-7 inference gateway for LLM clusters</m.p>
          <m.h1 id="hero-title" {...rise(0.06)}>Every request, routed to the GPU with its cache and the headroom to serve it.</m.h1>
          <m.p className="lede" {...rise(0.14)}>
            ThermaCache scores KV-cache affinity, GPU temperature, power draw, queue depth and VRAM pressure together before each
            request is dispatched. It sits in front of your existing serving stack, with no CUDA changes.
          </m.p>
          <m.div className="cta-row" {...rise(0.22)}>
            <Link to="/pilot" className="btn btn-primary">Request a pilot <ArrowRight aria-hidden="true" /></Link>
            <a href="#problem" className="btn btn-ghost">See how it works</a>
          </m.div>
          <div className="works">
            <span className="muted">Works with</span>
            <ul>{runtimes.map((r) => <li key={r}>{r}</li>)}</ul>
          </div>
        </section>

        <section className="ch" id="problem" data-ch={1} ref={reg(1)} aria-labelledby="ch1">
          <p className="kicker">The problem</p>
          <h2 id="ch1">Cache-aware routers pile heat onto the same GPUs.</h2>
          <p>
            Routers such as llm-d or SGLang’s prefix router send each request to the GPU that already holds its prompt prefix. Prefill is
            fast, but heavy work keeps landing on the same chips. Hotspots of 80–95°C follow, and the GPU throttles its clocks.
          </p>
          <Meter cache={0.9} heat={0.95} />
        </section>

        <section className="ch" data-ch={2} ref={reg(2)} aria-labelledby="ch2">
          <p className="kicker">The other half of the problem</p>
          <h2 id="ch2">Power-aware balancers keep GPUs cool and throw the cache away.</h2>
          <p>
            Spreading requests evenly protects thermals, but cache misses approach 100%. Long system prompts and context documents are
            recomputed from scratch on every GPU. Cache and power controllers run as separate layers that never see each other.
          </p>
          <Meter cache={0.05} heat={0.35} />
        </section>

        <section className="ch" id="how" data-ch={3} ref={reg(3)} aria-labelledby="ch3">
          <p className="kicker">How ThermaCache decides</p>
          <h2 id="ch3">It weighs cache and heat together, for every request.</h2>
          <p>
            For each request the gateway samples two GPUs (power of two choices) and scores both: a cache hit counts for a GPU, while queue
            depth, heat above a safe junction temperature and VRAM pressure count against it. The better score wins, so a hot GPU with the
            prefix can lose to a cool one that also has it.
          </p>
          <p className="muted">When the chance of a cache hit is below 20%, it falls back to plain queue-depth and thermal balancing.</p>
        </section>

        <section className="ch" data-ch={4} ref={reg(4)} aria-labelledby="ch4">
          <p className="kicker">Two paths</p>
          <h2 id="ch4">Hardware telemetry never touches the request path.</h2>
          <p>
            Node daemons push NVML and DCGM junction temperature, power draw and queue depth to the gateway every 100 ms. The request path
            reads that table and never waits on a hardware query. A hysteresis filter smooths the weights over seconds, so routes do not
            flap with the thermal inertia of cooling loops.
          </p>
          <p className="muted">In the scene the pulses are slowed down so they can be seen.</p>
        </section>
      </div>
      <div className="story-stage">
        <Stage policy={policy} />
      </div>
    </div>
  )
}

function Meter({ cache, heat: h }: { cache: number; heat: number }) {
  return (
    <div className="meter" role="img" aria-label={`Qualitative: cache reuse ${cache > 0.5 ? 'high' : 'very low'}, heat on busy GPUs ${h > 0.6 ? 'high' : 'moderate'}`}>
      <div><span>Cache reuse</span><i style={{ width: `${cache * 100}%` }} /></div>
      <div><span>Heat on busy GPUs</span><i className="hot" style={{ width: `${h * 100}%` }} /></div>
      <small className="muted">Qualitative</small>
    </div>
  )
}
