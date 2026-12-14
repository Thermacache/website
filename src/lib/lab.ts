// Toy model for the routing lab. Illustrative only; not a benchmark.
export type LabPolicy = 'cache' | 'spread' | 'thermacache'

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const N = 8, CAP = 3, PREFIXES = 80, HOT = 2, STEPS = 900

export function runLab(policy: LabPolicy, skew: number, load: number) {
  const r = rng(42)
  const caches: number[][] = Array.from({ length: N }, () => [])
  const heatLoad = new Array(N).fill(0)
  const temp = () => heatLoad.map((l) => Math.min(97, 50 + l * 3.6))
  const count = new Array(N).fill(0)
  let hits = 0, peak = 0, above = 0, rr = 0
  const sum = new Array(N).fill(0)
  const perStep = 0.6 + load * 5.4 // requests per tick
  let carry = 0
  for (let step = 0; step < STEPS; step++) {
    carry += perStep
    while (carry >= 1) {
      carry--
      const prefix = r() < skew ? Math.floor(r() * HOT) : HOT + Math.floor(r() * (PREFIXES - HOT))
      const holders = caches.map((c, i) => (c.includes(prefix) ? i : -1)).filter((i) => i >= 0)
      const t = temp()
      let g: number
      if (policy === 'spread') g = rr++ % N
      else if (policy === 'cache') g = holders.length ? holders[0] : heatLoad.indexOf(Math.min(...heatLoad))
      else {
        if (!holders.length) {
          // low hit probability: fall back to queue and thermal balancing
          const a = Math.floor(r() * N), b = Math.floor(r() * N)
          g = heatLoad[a] <= heatLoad[b] ? a : b
        } else {
          const a = holders[Math.floor(r() * holders.length)]
          const b = r() < 0.5 && holders.length > 1 ? holders[(holders.indexOf(a) + 1) % holders.length] : Math.floor(r() * N)
          const score = (i: number) => (caches[i].includes(prefix) ? 1 : 0) - Math.max(0, t[i] - 70) * 0.08 - heatLoad[i] * 0.05
          g = score(a) >= score(b) ? a : b
        }
      }
      const hit = caches[g].includes(prefix)
      if (hit) { hits++; caches[g] = [prefix, ...caches[g].filter((p) => p !== prefix)] }
      else caches[g] = [prefix, ...caches[g]].slice(0, CAP)
      heatLoad[g] += hit ? 0.6 : 1 // a miss means a full prefill: more work, more heat
      count[g]++
    }
    for (let i = 0; i < N; i++) heatLoad[i] *= 0.85
    const t = temp()
    if (step > 150) {
      const m = Math.max(...t)
      peak = Math.max(peak, m)
      if (m > 88) above++
      t.forEach((v, i) => (sum[i] += v))
    }
  }
  const total = count.reduce((a, b) => a + b, 0) || 1
  const measured = STEPS - 151
  return {
    temps: sum.map((s) => s / measured),
    share: count.map((c) => c / Math.max(...count, 1)),
    hitRate: hits / total,
    peak,
    throttle: above / measured,
  }
}
