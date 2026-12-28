import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { priorArt, runtimes, status } from '../content/data'
import './pages.css'

export default function Technology() {
  return (
    <>
      <header className="band page-head">
        <div className="wrap">
          <p className="kicker">Technology</p>
          <h1>Reconciling cache reuse and heat in dense GPU clusters.</h1>
          <p className="lede">What ThermaCache aims to do, where it stands today, and the prior work it builds on.</p>
        </div>
      </header>

      <section className="band slate-band" aria-labelledby="t-aim">
        <div className="wrap prose">
          <h2 id="t-aim">What it aims to do</h2>
          <p>
            Cache-aware routers send repeat prompts to the GPU that already holds their cache. That makes responses fast, but it keeps
            loading the same GPUs until they run hot and slow down. Spreading work evenly keeps GPUs cool, but throws the cache away.
          </p>
          <p>
            ThermaCache is a gateway that sits in front of your existing serving stack ({runtimes.join(', ')}) and aims to get both:
            keep cache reuse high while keeping GPUs out of the heat that makes them slow down. It needs no changes to your models or
            CUDA code.
          </p>
          <p className="muted">ThermaCache’s design is patent pending, so we do not publish how it works internally.</p>
        </div>
      </section>

      <section className="band paper" aria-labelledby="t-status">
        <div className="wrap prose">
          <h2 id="t-status">{status.title}</h2>
          <p>{status.intro}</p>
          <ul>
            {status.points.map((p) => <li key={p}>{p}</li>)}
          </ul>
        </div>
      </section>

      <section className="band" aria-labelledby="t-prior">
        <div className="wrap">
          <h2 id="t-prior">Prior work</h2>
          <p className="muted">Each system below tackles one side of the problem: cache reuse, or heat and power. ThermaCache aims to handle both together.</p>
          <div className="scroll-x">
            <table className="stack wide">
              <thead><tr><th>System</th><th>Venue</th><th>What it does</th><th>What it leaves open</th></tr></thead>
              <tbody>
                {priorArt.map((p) => (
                  <tr key={p.name}><td><b>{p.name}</b></td><td data-label="Venue">{p.venue}</td><td data-label="What it does">{p.mech}</td><td data-label="Leaves open">{p.gap}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="cta-row" style={{ marginTop: 40 }}>
            <Link to="/pilot" className="btn btn-primary">Request a pilot <ArrowRight aria-hidden="true" /></Link>
          </div>
        </div>
      </section>
    </>
  )
}
