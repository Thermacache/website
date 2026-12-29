// Site content. Only claims that have been measured on real GPUs go here,
// stated without internal design details.

export const GITHUB_URL = 'https://github.com/thermacache'

export const runtimes = ['vLLM', 'SGLang', 'TensorRT-LLM', 'Ollama', 'OpenAI-compatible APIs']

export const status = {
  title: 'Where ThermaCache stands today.',
  intro: 'ThermaCache is in early development. These are the only results we publish, and we say plainly what has not been tested yet.',
  points: [
    'On tests with rented data-centre GPUs in December 2026, ThermaCache matched SGLang’s cache-aware router on response time and beat simple round-robin routing. Those GPUs never got hot enough to slow down.',
    'On a laptop GPU that really slows down when hot (it lost 22% of its clock from about 75°C), ThermaCache read the real temperature and moved work away from it. Whether that makes answers faster on real hardware is not shown yet.',
    'Pilots start by measuring your own traffic, so any result we report to you comes from your hardware.',
  ],
}

export type Milestone = { when: string; title: string; body: string; state: 'done' | 'now' | 'next' }

export const roadmap: Milestone[] = [
  { when: '2026', title: 'Prototype', body: 'Early prototypes and simulations.', state: 'done' },
  { when: 'Dec 2026', title: 'First real-GPU tests', body: 'Tests on rented data-centre GPUs against SGLang’s cache-aware router and round-robin routing, and a first heat test on a laptop GPU that really throttles.', state: 'done' },
  { when: 'Q1 2027', title: 'Clean heat test and shadow pilot', body: 'A repeatable heat test, and a shadow pilot where ThermaCache watches real data-centre traffic without routing it.', state: 'next' },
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
  { name: 'Splitwise', venue: 'ISCA 2024', mech: 'Separates compute-bound prefill from memory-bound decode.', gap: 'Shows prefill power spikes; does not weigh cache reuse against heat.' },
  { name: 'SGLang router', venue: 'Open source, 2024', mech: 'Approximate radix tree over raw characters for prefix-aware routing.', gap: 'Concentrates hot prefixes with no thermal or power awareness.' },
  { name: 'llm-d', venue: 'Open source', mech: 'Kubernetes-native KV-cache-aware routing.', gap: 'No GPU thermal or power-draw telemetry in the routing decision.' },
  { name: 'DynamoLLM, GreenLLM', venue: '2024–2025', mech: 'Energy-optimal reconfiguration and phase-specific frequency scaling.', gap: 'Frequency scaling rather than request routing.' },
]
