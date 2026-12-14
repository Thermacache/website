// A small, deterministic-looking toy model that drives the story scene.
// It illustrates routing behaviour; it is not a benchmark and its numbers are not measurements.

export type Policy = 'arrival' | 'concentrate' | 'spread' | 'decide' | 'telemetry'

export const GPU_COUNT = 8
export const PREFIX_HOLDERS = [0, 2, 3, 5] // GPUs that hold the shared prompt prefix at the start

export type Gpu = { temp: number; kv: number; load: number; flash: number; throttled: boolean }
export type Packet = { to: number; t: number; hit: boolean; alive: boolean }
export type Decision = { cands: [number, number]; chosen: number; skipped: number | null; at: number }

export type SimState = {
  gpus: Gpu[]
  packets: Packet[]
  pulses: { from: number; t: number; alive: boolean }[]
  decision: Decision | null
  policy: Policy
  clock: number
  spawnIn: number
  pulseIn: number
  rr: number
}

export const presets: Record<Policy, { temps: number[]; kv: number[] }> = {
  arrival: { temps: [64, 61, 58, 57, 63, 59, 66, 58], kv: [2, 1, 2, 1, 0, 2, 0, 1] },
  concentrate: { temps: [93, 58, 52, 54, 55, 53, 56, 52], kv: [6, 0, 0, 0, 0, 0, 0, 0] },
  spread: { temps: [62, 63, 61, 62, 63, 61, 62, 63], kv: [0, 0, 0, 0, 0, 0, 0, 0] },
  decide: { temps: [84, 62, 58, 57, 66, 60, 63, 59], kv: [3, 0, 3, 1, 0, 2, 0, 1] },
  telemetry: { temps: [70, 63, 60, 58, 65, 61, 64, 59], kv: [2, 1, 2, 1, 0, 2, 1, 1] },
}

export function createSim(policy: Policy = 'arrival'): SimState {
  const p = presets[policy]
  return {
    gpus: p.temps.map((t, i) => ({ temp: t, kv: p.kv[i], load: 0, flash: 0, throttled: t > 88 })),
    packets: Array.from({ length: 32 }, () => ({ to: 0, t: 0, hit: false, alive: false })),
    pulses: Array.from({ length: 24 }, () => ({ from: 0, t: 0, alive: false })),
    decision: null,
    policy,
    clock: 0,
    spawnIn: 0.2,
    pulseIn: 0,
    rr: 0,
  }
}

/** Jump straight to a chapter's still frame (used for reduced motion and chapter changes). */
export function applyPreset(s: SimState, policy: Policy) {
  const p = presets[policy]
  s.policy = policy
  s.gpus.forEach((g, i) => { g.temp = p.temps[i]; g.kv = p.kv[i]; g.load = Math.max(0, (p.temps[i] - baseTemp[i]) / 9); g.flash = 0; g.throttled = g.temp > 88 })
  s.packets.forEach((k) => (k.alive = false))
  s.pulses.forEach((k) => (k.alive = false))
  s.decision = policy === 'decide' || policy === 'telemetry' ? { cands: [0, 2], chosen: 2, skipped: 0, at: s.clock } : null
}

const holders = (s: SimState) => s.gpus.map((g, i) => (g.kv > 0 ? i : -1)).filter((i) => i >= 0)

function pickTarget(s: SimState): { to: number; hit: boolean } {
  const g = s.gpus
  switch (s.policy) {
    case 'concentrate':
      return { to: 0, hit: true }
    case 'spread': {
      const to = s.rr++ % GPU_COUNT
      return { to, hit: false }
    }
    case 'decide':
    case 'telemetry': {
      let h = holders(s)
      if (h.length < 2) h = PREFIX_HOLDERS
      const a = h[Math.floor(Math.random() * h.length)]
      let b = h[Math.floor(Math.random() * h.length)]
      if (b === a) b = h[(h.indexOf(a) + 1) % h.length]
      // Joint score: cache hit minus heat and queue penalties. Illustrative weights.
      const score = (i: number) => (g[i].kv > 0 ? 1 : 0) - Math.max(0, g[i].temp - 70) * 0.06 - g[i].load * 0.15
      const chosen = score(a) >= score(b) ? a : b
      const other = chosen === a ? b : a
      s.decision = { cands: [a, b], chosen, skipped: g[other].temp > 75 ? other : null, at: s.clock }
      return { to: chosen, hit: g[chosen].kv > 0 }
    }
    default: {
      const h = holders(s)
      const to = Math.random() < 0.7 && h.length ? h[Math.floor(Math.random() * h.length)] : Math.floor(Math.random() * GPU_COUNT)
      return { to, hit: g[to].kv > 0 }
    }
  }
}

const baseTemp = [56, 54, 53, 52, 55, 53, 56, 52]

export function step(s: SimState, dt: number) {
  dt = Math.min(dt, 0.05)
  s.clock += dt
  const rate = s.policy === 'arrival' ? 0.42 : 0.24
  s.spawnIn -= dt
  if (s.spawnIn <= 0) {
    s.spawnIn = rate * (0.7 + Math.random() * 0.6)
    const slot = s.packets.find((p) => !p.alive)
    if (slot) {
      const { to, hit } = pickTarget(s)
      Object.assign(slot, { to, hit, t: 0, alive: true })
    }
  }
  for (const p of s.packets) {
    if (!p.alive) continue
    p.t += dt / 0.85
    if (p.t >= 1) {
      p.alive = false
      const g = s.gpus[p.to]
      g.load += s.policy === 'concentrate' ? 1.4 : 1
      if (s.policy === 'spread') { g.flash = 1; g.kv = 0 } // miss: prefix recomputed from scratch
      else if (p.hit) g.kv = Math.min(6, g.kv + (s.policy === 'concentrate' ? 1 : 0.25))
      else { g.flash = 1; g.kv = Math.min(6, g.kv + 1) }
    }
  }
  if (s.policy === 'telemetry') {
    s.pulseIn -= dt
    if (s.pulseIn <= 0) {
      s.pulseIn = 0.9 // the real daemon reports every 100 ms; slowed down here so it can be seen
      for (let i = 0; i < GPU_COUNT; i++) {
        const slot = s.pulses.find((p) => !p.alive)
        if (slot) Object.assign(slot, { from: i, t: -i * 0.04, alive: true })
      }
    }
  }
  for (const p of s.pulses) if (p.alive) { p.t += dt / 1.1; if (p.t >= 1) p.alive = false }
  for (let i = 0; i < GPU_COUNT; i++) {
    const g = s.gpus[i]
    g.load = Math.max(0, g.load - g.load * dt * (s.policy === 'concentrate' ? 0.6 : 0.85))
    const target = Math.min(95, baseTemp[i] + g.load * 9)
    g.temp += (target - g.temp) * Math.min(1, dt * 0.6)
    if (s.policy === 'spread') g.kv = Math.max(0, g.kv - dt * 0.8)
    if (s.policy === 'concentrate' && i !== 0) g.kv = Math.max(0, g.kv - dt * 0.5)
    g.flash = Math.max(0, g.flash - dt * 2.2)
    g.throttled = g.temp > 88
  }
}

/** 0 at 50°C, 1 at 95°C. */
export const heat = (t: number) => Math.max(0, Math.min(1, (t - 50) / 45))

export const chapterPolicies: Policy[] = ['arrival', 'concentrate', 'spread', 'decide', 'telemetry']
