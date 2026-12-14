import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import Ev from '../components/Ev'
import { benchmarks, hardwareNote, priorArt, providers } from '../content/data'
import './pages.css'

export default function Technology() {
  return (
    <>
      <header className="band page-head">
        <div className="wrap">
          <p className="kicker">Technology</p>
          <h1>Reconciling cache locality and power limits in dense GPU clusters.</h1>
          <p className="lede">How the gateway decides, what it reads from the hardware, how it shares GPUs between models, and where it stands against prior work.</p>
        </div>
      </header>

      <section className="band slate-band" aria-labelledby="t-arch">
        <div className="wrap prose">
          <h2 id="t-arch">Decoupled dual-path gateway</h2>
          <p>Early designs explored eBPF packet inspection, centralised shadow radix trees and standard Bloom filters. Each failed a systems test: eBPF cannot see GPU VRAM, Bloom filters cannot delete entries when vLLM evicts KV blocks (so false positives become permanent), and a PID loop on lagging GPU temperatures oscillates. The current design separates the two time scales.</p>
          <div className="two">
            <div>
              <h3>In-band fast path</h3>
              <p>Deterministic sub-token chunk fingerprints are matched against <b>epoch-versioned Cuckoo filter</b> hints streamed from each worker. Cuckoo filters support deletion and epochs expire stale entries, so evicted blocks stop attracting traffic. No BPE re-tokenisation, no global locks on the critical path.</p>
              <p>Target routing overhead: under 150 µs per request <Ev k="target" /></p>
            </div>
            <div>
              <h3>Out-of-band slow path</h3>
              <p>Synchronous NVML queries block for 10–50 ms, so they are banned from the request path. Lightweight node daemons push DCGM/NVML junction temperature, power draw and queue depth over UDP, gRPC or Prometheus every 100 ms into a lock-free state table in the gateway.</p>
            </div>
          </div>
          <h3>Power-of-two-choices joint scheduler</h3>
          <p>Instead of mirroring a global radix tree on every node, the gateway samples two candidate workers per request and computes:</p>
          <pre className="eq"><code>Score(n, m) = w_cache · CacheHit(n, m) − w_queue · QueueDepth(n, m) − w_power · PowerPenalty(n) − w_mem · VRAMPressure(n, m)</code></pre>
          <p>PowerPenalty applies when junction temperature passes a safe threshold (T<sub>j</sub> &gt; 70°C). A PID hysteresis filter with a deadband smooths admission weights over multi-second windows to stop route flapping. Below a 20% hit probability, the scheduler falls back to queue-depth and thermal-headroom balancing.</p>
        </div>
      </section>

      <section className="band" aria-labelledby="t-co">
        <div className="wrap prose">
          <h2 id="t-co">Multi-model co-location and stranded VRAM</h2>
          <p>A single small model on an 80 GB GPU leaves most of its memory idle. Naive co-location brings out-of-memory crashes from unpredictable KV growth, fragmentation and uncoordinated thermal spikes. ThermaCache isolates models in three layers:</p>
          <ol className="num">
            <li><b>CUDA MPS partitions</b> give each co-located model its own hardware context, with a static slab for weights and a dynamic pool for KV blocks.</li>
            <li><b>Paged memory bounds</b> integrate with PagedAttention and RadixAttention managers and enforce per-container guard bands.</li>
            <li><b>Immediate reclaim</b> frees finished sequences’ KV blocks as soon as they complete, so active batches can grow.</li>
          </ol>
          <p className="muted">The 9-model co-location suite ran with zero out-of-memory crashes on a 15 GB Colab GPU <Ev k="measured" /></p>
        </div>
      </section>

      <section className="band slate-band" aria-labelledby="t-prov">
        <div className="wrap prose">
          <h2 id="t-prov">Provider adapters</h2>
          <p>One core gateway, with an adapter per inference runtime behind a common <code>BaseProvider</code> interface:</p>
          <ul className="plist">
            {providers.map((p) => <li key={p.file}><code>{p.file}</code><span>{p.body}</span></li>)}
          </ul>
        </div>
      </section>

      <section className="band paper" aria-labelledby="t-bench">
        <div className="wrap">
          <h2 id="t-bench">Every benchmark run</h2>
          <p>{hardwareNote}</p>
          <div className="scroll-x">
            <table className="stack wide">
              <thead><tr><th>Suite</th><th>Setup</th><th>Cache hit rate</th><th>Latency</th><th>Peak temp</th><th>Stability</th><th>Type</th></tr></thead>
              <tbody>
                {benchmarks.map((b) => (
                  <tr key={b.suite}>
                    <td><b>{b.suite}</b></td><td data-label="Setup">{b.setup}</td><td data-label="Hit rate">{b.hit}</td><td data-label="Latency">{b.latency}</td><td data-label="Peak temp">{b.temp}</td><td data-label="Stability">{b.stability}</td><td data-label="Type"><Ev k={b.ev} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="t-prior">
        <div className="wrap">
          <h2 id="t-prior">Prior work, and the gap it leaves</h2>
          <p className="muted">Each system below tackles one side of the problem. None quantifies the joint trade-off between KV-cache reuse and thermal and power headroom.</p>
          <div className="scroll-x">
            <table className="stack wide">
              <thead><tr><th>System</th><th>Venue</th><th>Mechanism</th><th>Gap ThermaCache addresses</th></tr></thead>
              <tbody>
                {priorArt.map((p) => (
                  <tr key={p.name}><td><b>{p.name}</b></td><td data-label="Venue">{p.venue}</td><td data-label="Mechanism">{p.mech}</td><td data-label="Gap">{p.gap}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="cta-row" style={{ marginTop: 40 }}>
            <Link to="/pilot" className="btn btn-primary">Request a pilot <ArrowRight aria-hidden="true" /></Link>
            <Link to="/#lab" className="btn btn-ghost">Try the routing lab</Link>
          </div>
        </div>
      </section>
    </>
  )
}
