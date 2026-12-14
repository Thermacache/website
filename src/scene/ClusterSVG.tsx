import { useMemo } from 'react'
import { presets, heat, type Policy } from './sim'

// Static isometric drawing of the cluster. Used as the poster while the 3D loads,
// and as the complete fallback when WebGL is unavailable.

const C = Math.cos(Math.PI / 6)
const P = (x: number, y: number, z: number): [number, number] => [(x - y) * C, (x + y) * 0.5 - z]
const hx = (h: string) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16))
const mix = (a: string, b: string, t: number) => {
  const A = hx(a), B = hx(b)
  return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'
}
const ramp = (t: number) =>
  t < 0.5 ? mix('#2D4263', '#8EA3C7', t * 2) : t < 0.75 ? mix('#8EA3C7', '#E2664A', (t - 0.5) * 4) : mix('#E2664A', '#C84B31', (t - 0.75) * 4)
const shade = (c: string, k: number) => c.replace(/\d+/g, (v) => String(Math.round(+v * k)))

type Opts = { temps: number[]; kv: number[]; cand?: number[]; route?: number[]; skip?: number; tel?: boolean }

const extra: Record<Policy, Partial<Opts>> = {
  arrival: { route: [1, 5] },
  concentrate: { route: [0] },
  spread: { route: [0, 2, 4, 6, 7] },
  decide: { cand: [0, 2], route: [2], skip: 0 },
  telemetry: { tel: true },
}

function build(o: Opts) {
  const pts: [number, number][] = []
  let out: string[] = []
  const poly = (ps: [number, number][], fill: string, attrs = '') => {
    ps.forEach((p) => pts.push(p))
    out.push(`<polygon points="${ps.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')}" fill="${fill}" ${attrs}/>`)
  }
  const box = (x: number, y: number, z: number, w: number, d: number, h: number, c: string) => {
    poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)], shade(c, 0.55))
    poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], shade(c, 0.75))
    poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], c, 'stroke="rgba(236,219,186,.25)" stroke-width=".6"')
  }
  const n = o.temps.length, cols = 4
  const gp = (i: number) => ({ x: (i % cols) * 66, y: Math.floor(i / cols) * 104 })
  box(-14, -14, -10, cols * 66 + 6, 2 * 104 - 8, 10, 'rgb(40,42,48)')
  const order = [...Array(n).keys()].sort((a, b) => gp(a).x + gp(a).y - (gp(b).x + gp(b).y))
  const glow: string[] = [], labels: string[] = []
  order.forEach((i) => {
    const { x, y } = gp(i)
    const h = heat(o.temps[i])
    const col = ramp(h)
    box(x, y, 0, 44, 68, 16, col)
    for (let k = 0; k < 6; k++) box(x + 4 + k * 6.6, y + 6, 16, 2.4, 56, 6, shade(col, 0.9))
    const kv = o.kv[i] || 0
    for (let k = 0; k < kv; k++) box(x + 6, y + 10, 22 + k * 4, 32, 48, 2, 'rgb(236,219,186)')
    if (h > 0.7) {
      const c = P(x + 22, y + 34, 10)
      glow.push(`<ellipse cx="${c[0]}" cy="${c[1]}" rx="70" ry="40" fill="url(#tc-hot)" opacity="${((h - 0.6) * 2).toFixed(2)}"/>`)
    }
    const l = P(x + 44, y + 68, 0)
    labels.push(`<text x="${(l[0] - 28).toFixed(1)}" y="${(l[1] + 16).toFixed(1)}" font-family="JetBrains Mono Variable,monospace" font-size="10" stroke="#191919" stroke-width="3" paint-order="stroke" fill="${h > 0.7 ? '#E2664A' : 'rgba(236,219,186,.75)'}">GPU ${i + 1} · ${o.temps[i]}°</text>`)
  })
  const gx = cols * 33 - 30, gy = 2 * 52 - 30, gz = 190
  const top = (i: number) => { const { x, y } = gp(i); return P(x + 22, y + 34, 24 + (o.kv[i] || 0) * 4) }
  const g0 = P(gx + 30, gy + 30, gz)
  const lines: string[] = []
  if (o.tel) for (let i = 0; i < n; i++) {
    const a = top(i)
    lines.push(`<path d="M${a[0]},${a[1]} L${g0[0]},${g0[1]}" stroke="#8EA3C7" stroke-width="1" stroke-dasharray="1 5" fill="none"/>`)
    for (let r = 1; r <= 2; r++) { const q = [a[0] + ((g0[0] - a[0]) * r) / 3, a[1] + ((g0[1] - a[1]) * r) / 3]; lines.push(`<circle cx="${q[0]}" cy="${q[1]}" r="3" fill="none" stroke="#8EA3C7"/>`) }
  }
  ;(o.cand || []).forEach((i) => { const a = top(i); lines.push(`<path d="M${g0[0]},${g0[1]} L${a[0]},${a[1]}" stroke="rgba(236,219,186,.55)" stroke-width="1.2" stroke-dasharray="4 4" fill="none"/>`) })
  ;(o.route || []).forEach((i) => {
    const a = top(i), m = [(g0[0] + a[0]) / 2 + 18, (g0[1] + a[1]) / 2 - 10]
    lines.push(`<path d="M${g0[0]},${g0[1]} Q${m[0]},${m[1]} ${a[0]},${a[1]}" stroke="#ECDBBA" stroke-width="2.2" fill="none"/>`, `<circle cx="${a[0]}" cy="${a[1]}" r="3.5" fill="#ECDBBA"/>`)
  })
  if (o.skip != null) { const a = top(o.skip); lines.push(`<text x="${a[0] - 16}" y="${a[1] - 10}" font-family="Geist Variable,sans-serif" font-size="12" stroke="#191919" stroke-width="3" paint-order="stroke" fill="#E2664A">skipped</text>`) }
  const gpar: string[] = []
  const save = out
  out = gpar
  box(gx, gy, gz, 60, 60, 10, 'rgb(34,37,44)')
  const ring = [P(gx + 8, gy + 8, gz + 10.5), P(gx + 52, gy + 8, gz + 10.5), P(gx + 52, gy + 52, gz + 10.5), P(gx + 8, gy + 52, gz + 10.5)]
  gpar.push(`<polygon points="${ring.map((p) => p.join(',')).join(' ')}" fill="none" stroke="#E2664A" stroke-width="1"/>`)
  const gl = P(gx + 60, gy, gz + 10)
  gpar.push(`<text x="${gl[0] + 8}" y="${gl[1]}" font-family="Geist Variable,sans-serif" font-size="12" fill="rgba(236,219,186,.85)">ThermaCache gateway</text>`)
  out = save
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), pad = 26
  const vb = [Math.min(...xs) - pad - 30, Math.min(...ys) - pad - 24, Math.max(...xs) - Math.min(...xs) + pad * 2 + 90, Math.max(...ys) - Math.min(...ys) + pad * 2 + 40]
  return {
    viewBox: vb.map((v) => v.toFixed(0)).join(' '),
    html: `<defs><radialGradient id="tc-hot"><stop offset="0" stop-color="#C84B31" stop-opacity=".7"/><stop offset="1" stop-color="#C84B31" stop-opacity="0"/></radialGradient></defs>${glow.join('')}${out.join('')}${lines.join('')}${gpar.join('')}${labels.join('')}`,
  }
}

const alt: Record<Policy, string> = {
  arrival: 'Eight GPUs under the ThermaCache gateway, with requests routed to GPUs that hold the cached prompt prefix.',
  concentrate: 'Cache-only routing: every request goes to GPU 1, which overheats to 93 degrees while the others stay cool.',
  spread: 'Even spreading: all GPUs stay around 62 degrees but no GPU keeps the cached prefix.',
  decide: 'ThermaCache decision: two GPUs with the cached prefix are sampled; GPU 1 at 84 degrees is skipped and GPU 3 at 58 degrees receives the request.',
  telemetry: 'Telemetry loop: every GPU reports temperature, power and queue depth to the gateway.',
}

export default function ClusterSVG({ policy, className }: { policy: Policy; className?: string }) {
  const { viewBox, html } = useMemo(() => build({ ...presets[policy], ...extra[policy] } as Opts), [policy])
  return <svg className={className} viewBox={viewBox} role="img" aria-label={alt[policy]} dangerouslySetInnerHTML={{ __html: html }} />
}
