// Single source of truth for every number on the site.
// Each figure carries an evidence label so it can never be shown without one.
// Sources: ThermaCache master context v2 (Dec 2026), sections 4 and 6.

export type Evidence = 'measured' | 'simulated' | 'target' | 'assumption' | 'modelled'

export const evidenceText: Record<Evidence, { label: string; help: string }> = {
  measured: { label: 'Measured', help: 'Recorded on prototype hardware: Colab T4 or RTX 3050 Ti laptop GPU, small Qwen2.5 models.' },
  simulated: { label: 'Simulated', help: 'From simulations or synthetic test harnesses, not from real GPU runs. Includes the 50-stream test.' },
  target: { label: 'Target', help: 'An engineering goal that has not been reached or measured yet.' },
  assumption: { label: 'Assumption', help: 'A modelling input that has not been measured. Tested in the Q1 2027 8×H100 run.' },
  modelled: { label: 'Modelled', help: 'Calculated from the assumption above, not observed.' },
}

export const GITHUB_URL = 'https://github.com/thermacache'

export const runtimes = ['vLLM', 'SGLang', 'TensorRT-LLM', 'Ollama', 'OpenAI-compatible APIs']

export type Headline = { value: string; title: string; detail: string; ev: Evidence }

export const headlines: Headline[] = [
  { value: '71.1%', title: 'Faster time to first token on cache hits', detail: 'Simulated 50-stream test (no model loaded, synthetic latencies). Not a measured result.', ev: 'simulated' },
  { value: '0', title: 'Out-of-memory crashes', detail: 'Simulated 50-stream test; no GPU memory was allocated. Not a measured result.', ev: 'simulated' },
  { value: '61.2°C', title: 'Peak GPU temperature', detail: 'Simulated 50-stream test (synthetic temperatures). Not a measured result.', ev: 'simulated' },
  { value: '64%', title: 'Lower P99 latency', detail: '6,421 ms vs 17,864 ms for cache-only routing in a 4-node model, zero throttling events.', ev: 'simulated' },
]

export const hardwareNote =
  'Measured on small models (Qwen2.5-0.5B and 1.5B, plus a 9-model co-location suite) on a Colab T4 and an RTX 3050 Ti laptop GPU. These are prototype results, not production-scale numbers. H100 validation is planned for Q1 2027.'

export type Bench = { suite: string; setup: string; hit: string; latency: string; temp: string; stability: string; ev: Evidence }

export const benchmarks: Bench[] = [
  { suite: '4-node cluster simulation', setup: 'Zipfian skew, 2,000 iterations', hit: '91.4% (95.2–97.6% uniform / bursty)', latency: 'P99 6,421 ms vs 17,864 ms cache-only', temp: 'under 70.0°C vs 95.0°C cache-only', stability: '0 throttling events', ev: 'simulated' },
  { suite: 'Single model, live CUDA', setup: 'Qwen2.5-0.5B, 20 sequential requests', hit: '90.0% (18/20)', latency: '1.677 s cold, 0.488–0.555 s warm (0.600 s avg)', temp: '52.0°C', stability: '0 OOM', ev: 'measured' },
  { suite: 'Two models, live CUDA', setup: 'Qwen2.5-0.5B + 1.5B-Instruct, 20 requests', hit: '90.0% (18/20)', latency: '0.549 s avg (0.471–0.591 s)', temp: '63.0°C', stability: '0 OOM, failover worked on all 20 requests', ev: 'measured' },
  { suite: '9-model co-location', setup: '9 models on a 15 GB Colab GPU, 10 un-skewed requests', hit: '10.0%', latency: '0.727 s avg', temp: '54.0°C', stability: '0 OOM', ev: 'measured' },
  { suite: '50-stream stress test', setup: '50 parallel workers, 9 co-located models', hit: '46.0% on a randomised stream', latency: '0.063 s hit vs 0.217 s miss, P99 1.047 s', temp: '61.2°C (limit 63°C)', stability: '0 OOM, average queue 1.96', ev: 'simulated' },
]

export type Limitation = { found: string; fix: string; target: string }

export const limitations: Limitation[] = [
  { found: 'Warm time to first token of about 600 ms on short prompts at single concurrency.', fix: 'Move the fast path to non-blocking async I/O with byte-level prefix fingerprints instead of re-tokenising.', target: 'Under 10 ms of gateway overhead' },
  { found: 'Prototype CPU use of 92–100% on active nodes.', fix: 'Move NVML/DCGM polling out of the request loop into a 100 ms background daemon writing to a lock-free table.', target: 'Under 15% CPU' },
  { found: 'Hit rate falls to 10.0% on un-skewed traffic and 46.0% on a randomised stream.', fix: 'Automatic fallback to queue-depth and thermal-headroom balancing when the chance of a hit is below 20%. Pilots measure your real hit rate first.', target: 'No regression on low-reuse traffic' },
]

export const economics = {
  oneTimeDeferral: 12000,
  annualDeferral: 3000,
  energy: 44.7,
  annualValue: 3044.7,
  tiers: [
    { name: '10% gain-share', price: 304.47, keep: 2740.23, roi: '9×', note: 'Default commercial tier' },
    { name: '20% power-constrained', price: 608.94, keep: 2435.76, roi: '4×', note: 'For power- or cooling-limited sites' },
  ],
  fleet: 4585500,
  scenarios: [
    { label: '1% adoption', gpus: 45855, t10: 13.96, t20: 27.92 },
    { label: '3% adoption', gpus: 137565, t10: 41.88, t20: 83.77 },
    { label: '5% adoption', gpus: 229275, t10: 69.81, t20: 139.61 },
  ],
  ceiling: { t10: 1.4, t20: 2.79 },
}

export type Milestone = { when: string; title: string; body: string; state: 'done' | 'now' | 'next' }

export const roadmap: Milestone[] = [
  { when: '2026', title: 'Prototype', body: 'Cluster simulation, single- and multi-model CUDA prototypes, and the 50-stream co-location stress test.', state: 'done' },
  { when: 'Dec 2026', title: 'vLLM plugin', body: 'Prototype tested against mock engines only. No public plugin repository yet.', state: 'now' },
  { when: 'Q1 2027', title: 'Open alpha and H100 validation', body: 'v0.1.0-alpha developer preview on PyPI. 8×H100 run under skewed traffic to confirm, revise or reject the capacity assumption. Upstream RFCs to vLLM, SGLang and llm-d.', state: 'next' },
  { when: 'Then', title: 'Design-partner pilots', body: '14-day pilots on 2–8 GPU staging racks, using each partner’s own prompt traces.', state: 'next' },
]

export const pilotSteps = [
  { title: 'Discovery', body: 'Fleet size, cooling overhead, how often GPUs pass 80°C, and your P99 latency spikes.' },
  { title: '10-minute demo', body: 'Drop-in proxy routing on a two-node vLLM or SGLang staging setup, with no CUDA changes.' },
  { title: '14-day pilot', body: 'Your own prompt traces on a 2–8 GPU staging rack. We measure your real cache hit rate first.' },
  { title: 'ROI report', body: 'Measured first-token latency, thermal headroom and projected savings, before any price is discussed.' },
]

export const priorArt = [
  { name: 'TAPAS', venue: 'ASPLOS 2025', mech: 'Thermal- and power-aware request routing for LLM clusters.', gap: 'Names KV-cache reuse as a competing objective but does not quantify the trade-off against it.' },
  { name: 'POLCA', venue: 'ASPLOS 2024', mech: 'Power oversubscription for LLM inference clusters.', gap: 'Cluster power provisioning rather than per-request cache-aware routing.' },
  { name: 'Splitwise', venue: 'ISCA 2024', mech: 'Separates compute-bound prefill from memory-bound decode.', gap: 'Shows prefill power spikes; does not coordinate prefix-cache hints with thermal headroom.' },
  { name: 'SGLang router', venue: 'Open source, 2024', mech: 'Approximate radix tree over raw characters for prefix-aware routing.', gap: 'Concentrates hot prefixes with no thermal or power awareness.' },
  { name: 'llm-d', venue: 'Open source', mech: 'Kubernetes-native KV-cache-aware routing.', gap: 'No GPU thermal or power-draw telemetry in the routing decision.' },
  { name: 'DynamoLLM, GreenLLM', venue: '2024–2025', mech: 'Energy-optimal reconfiguration and phase-specific frequency scaling.', gap: 'Frequency scaling rather than L7 joint cache-thermal routing.' },
]

export const providers = [
  { file: 'vllm_provider', body: 'vLLM OpenAI-compatible endpoints with PagedAttention context matching and batch tracking.' },
  { file: 'ollama_provider', body: 'Ollama desktop and server endpoints for zero-config local and edge testing.' },
  { file: 'generic_openai_provider', body: 'Chunked HTTP streaming passthrough for SGLang, TensorRT-LLM and LMDeploy.' },
  { file: 'airllm_provider', body: 'Proxy for AirLLM layer-wise offloading on memory-constrained hardware.' },
]
