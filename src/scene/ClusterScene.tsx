import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { GPU_COUNT, applyPreset, heat, step, type Policy, type SimState } from './sim'

// Palette
const SLATE = new THREE.Color('#2D4263')
const SLATE_T = new THREE.Color('#8EA3C7')
const BONE = new THREE.Color('#ECDBBA')
const EMBER_T = new THREE.Color('#E2664A')
const EMBER = new THREE.Color('#C84B31')

function ramp(h: number, out: THREE.Color) {
  if (h < 0.5) return out.copy(SLATE).lerp(SLATE_T, h * 2)
  if (h < 0.75) return out.copy(SLATE_T).lerp(EMBER_T, (h - 0.5) * 4)
  return out.copy(EMBER_T).lerp(EMBER, (h - 0.75) * 4)
}

// Layout: 4 x 2 blades on a base, gateway above.
const COLS = 4
const SX = 1.55
const SZ = 2.3
export const gpuPos = (i: number) =>
  new THREE.Vector3(((i % COLS) - (COLS - 1) / 2) * SX, 0, (Math.floor(i / COLS) - 0.5) * SZ)
const GATE = new THREE.Vector3(0, 3.4, -0.2)
const BODY = { w: 1.15, h: 0.36, d: 1.8 }
const FINS = 7
const KV_MAX = 6

type Cam = { pos: [number, number, number]; look: [number, number, number] }
const cams: Record<Policy, Cam> = {
  arrival: { pos: [6.2, 6.0, 7.4], look: [0, 1.0, 0] },
  concentrate: { pos: [3.2, 6.2, 7.4], look: [-1.4, 1.0, -0.8] },
  spread: { pos: [0.01, 7.6, 7.2], look: [0, 0.6, 0] },
  decide: { pos: [5.2, 5.4, 6.2], look: [-0.4, 1.4, -0.2] },
  telemetry: { pos: [8.4, 4.2, 6.6], look: [0, 1.6, 0] },
}

function haloTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, 'rgba(255,140,100,0.95)')
  r.addColorStop(0.35, 'rgba(200,75,49,0.45)')
  r.addColorStop(1, 'rgba(200,75,49,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

type Props = { sim: SimState; policy: Policy; reduced: boolean; tier: 'high' | 'low'; active: boolean }

function Rig({ policy, reduced }: { policy: Policy; reduced: boolean }) {
  const { camera, pointer } = useThree()
  const look = useRef(new THREE.Vector3(...cams.arrival.look))
  const tmp = useMemo(() => new THREE.Vector3(), [])
  useEffect(() => {
    if (reduced) {
      camera.position.set(...cams[policy].pos)
      look.current.set(...cams[policy].look)
      camera.lookAt(look.current)
    }
  }, [policy, reduced, camera])
  useFrame((_, dt) => {
    if (reduced) return
    const c = cams[policy]
    const k = 1 - Math.exp(-dt * 1.6)
    tmp.set(c.pos[0] + pointer.x * 0.6, c.pos[1] + pointer.y * 0.35, c.pos[2])
    camera.position.lerp(tmp, k)
    look.current.lerp(tmp.set(...c.look), k)
    camera.lookAt(look.current)
  })
  return null
}

function Cluster({ sim, policy, reduced }: { sim: SimState; policy: Policy; reduced: boolean }) {
  const bodies = useRef<(THREE.Mesh | null)[]>([])
  const halos = useRef<(THREE.Mesh | null)[]>([])
  const fins = useRef<THREE.InstancedMesh>(null)
  const kv = useRef<THREE.InstancedMesh>(null)
  const packets = useRef<THREE.InstancedMesh>(null)
  const pulses = useRef<THREE.InstancedMesh>(null)
  const candA = useRef<THREE.Mesh>(null)
  const candB = useRef<THREE.Mesh>(null)
  const halo = useMemo(haloTexture, [])
  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const v = useMemo(() => new THREE.Vector3(), [])
  const s = useMemo(() => new THREE.Vector3(), [])
  const col = useMemo(() => new THREE.Color(), [])
  const ctrl = useMemo(() => new THREE.Vector3(), [])
  const invalidate = useThree((st) => st.invalidate)

  const bodyMats = useMemo(
    () => Array.from({ length: GPU_COUNT }, () => new THREE.MeshStandardMaterial({ color: SLATE, metalness: 0.55, roughness: 0.38, emissive: EMBER, emissiveIntensity: 0 })),
    [],
  )
  const beams = useMemo(
    () => [0, 1].map(() => new THREE.Line(new THREE.BufferGeometry().setFromPoints([GATE, GATE]), new THREE.LineDashedMaterial({ color: BONE, dashSize: 0.12, gapSize: 0.1, transparent: true }))),
    [],
  )

  useEffect(() => {
    applyPreset(sim, policy)
    invalidate()
  }, [policy, sim, invalidate])

  const topOf = (i: number, out: THREE.Vector3) => out.copy(gpuPos(i)).setY(BODY.h + 0.18 + Math.round(sim.gpus[i].kv) * 0.07)

  useFrame((state, dt) => {
    if (!reduced) step(sim, dt)
    const t = state.clock.elapsedTime
    // GPUs
    for (let i = 0; i < GPU_COUNT; i++) {
      const g = sim.gpus[i]
      const h = heat(g.temp)
      const mat = bodyMats[i]
      ramp(h, mat.color)
      mat.emissiveIntensity = h > 0.55 ? (h - 0.55) * 1.6 + g.flash * 0.5 : g.flash * 0.6
      mat.emissive.copy(g.flash > 0.05 && h < 0.6 ? BONE : EMBER)
      const b = bodies.current[i]
      if (b) b.position.y = BODY.h / 2 + (g.throttled && !reduced ? Math.sin(t * 40) * 0.012 : 0)
      const hm = halos.current[i]
      if (hm) {
        const o = Math.max(0, (h - 0.6) * 2.2)
        ;(hm.material as THREE.MeshBasicMaterial).opacity = o
        hm.visible = o > 0.01
        const sc = 2.4 + (reduced ? 0 : Math.sin(t * 2 + i) * 0.12)
        hm.scale.set(sc, sc * 1.3, 1)
      }
      // fins
      if (fins.current) {
        for (let f = 0; f < FINS; f++) {
          const p = gpuPos(i)
          v.set(p.x - BODY.w / 2 + 0.14 + f * ((BODY.w - 0.28) / (FINS - 1)), BODY.h + 0.08, p.z + 0.1)
          m.compose(v, q.identity(), s.set(1, 1, 1))
          fins.current.setMatrixAt(i * FINS + f, m)
          fins.current.setColorAt(i * FINS + f, ramp(h, col).multiplyScalar(0.8))
        }
      }
      // KV plates
      if (kv.current) {
        const n = Math.round(g.kv)
        for (let k = 0; k < KV_MAX; k++) {
          const p = gpuPos(i)
          v.set(p.x, BODY.h + 0.2 + k * 0.07, p.z - 0.12)
          s.setScalar(k < n ? 1 : 0)
          m.compose(v, q.identity(), s)
          kv.current.setMatrixAt(i * KV_MAX + k, m)
        }
      }
    }
    if (fins.current) { fins.current.instanceMatrix.needsUpdate = true; if (fins.current.instanceColor) fins.current.instanceColor.needsUpdate = true }
    if (kv.current) kv.current.instanceMatrix.needsUpdate = true

    // packets: quadratic curve gateway -> GPU top
    if (packets.current) {
      sim.packets.forEach((p, idx) => {
        if (!p.alive || p.t < 0) {
          m.compose(v.set(0, -50, 0), q.identity(), s.setScalar(0))
        } else {
          const end = topOf(p.to, new THREE.Vector3())
          ctrl.copy(GATE).lerp(end, 0.5).setY(GATE.y * 0.75)
          const u = p.t
          v.set(
            (1 - u) * (1 - u) * GATE.x + 2 * (1 - u) * u * ctrl.x + u * u * end.x,
            (1 - u) * (1 - u) * (GATE.y - 0.2) + 2 * (1 - u) * u * ctrl.y + u * u * end.y,
            (1 - u) * (1 - u) * GATE.z + 2 * (1 - u) * u * ctrl.z + u * u * end.z,
          )
          m.compose(v, q.identity(), s.setScalar(1))
        }
        packets.current!.setMatrixAt(idx, m)
      })
      packets.current.instanceMatrix.needsUpdate = true
    }
    // telemetry pulses: rings rising from GPU to gateway
    if (pulses.current) {
      sim.pulses.forEach((p, idx) => {
        if (!p.alive || p.t < 0) m.compose(v.set(0, -50, 0), q.identity(), s.setScalar(0))
        else {
          const a = gpuPos(p.from).setY(BODY.h + 0.3)
          v.copy(a).lerp(GATE, p.t)
          q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2)
          m.compose(v, q, s.setScalar(1 - p.t * 0.6))
        }
        pulses.current!.setMatrixAt(idx, m)
      })
      pulses.current.instanceMatrix.needsUpdate = true
      pulses.current.visible = policy === 'telemetry'
    }
    // decision lines (illustration only)
    const d = sim.decision
    const showD = !!d && (policy === 'decide' || policy === 'telemetry')
    ;[candA, candB].forEach((r, j) => {
      if (!r.current) return
      r.current.visible = showD
      if (showD) { topOf(d!.cands[j], r.current.position); r.current.position.y += 0.25 }
    })
    beams.forEach((line, j) => {
      line.visible = showD
      if (showD) {
        const end = topOf(d!.cands[j], new THREE.Vector3())
        line.geometry.setFromPoints([GATE.clone().setY(GATE.y - 0.15), end])
        const mat = line.material as THREE.LineDashedMaterial
        mat.color.copy(d!.cands[j] === d!.chosen ? BONE : EMBER_T)
        mat.opacity = d!.cands[j] === d!.chosen ? 0.9 : 0.55
        line.computeLineDistances()
      }
    })
  })

  return (
    <group>
      {/* base */}
      <mesh position={[0, -0.12, 0]} receiveShadow>
        <boxGeometry args={[COLS * SX + 0.9, 0.24, 2 * SZ + 0.9]} />
        <meshStandardMaterial color="#26282e" metalness={0.3} roughness={0.8} />
      </mesh>
      <gridHelper args={[COLS * SX + 0.9, 16, '#3a3d44', '#2f3238']} position={[0, 0.005, 0]} />
      {Array.from({ length: GPU_COUNT }, (_, i) => {
        const p = gpuPos(i)
        return (
          <group key={i}>
            <mesh ref={(el) => { bodies.current[i] = el }} position={[p.x, BODY.h / 2, p.z]} material={bodyMats[i]} castShadow>
              <boxGeometry args={[BODY.w, BODY.h, BODY.d]} />
            </mesh>
            {/* bracket at the front, like a PCIe card edge */}
            <mesh position={[p.x, BODY.h / 2, p.z + BODY.d / 2 + 0.03]}>
              <boxGeometry args={[BODY.w * 0.96, BODY.h * 0.9, 0.05]} />
              <meshStandardMaterial color="#15171b" metalness={0.6} roughness={0.4} />
            </mesh>
            <mesh ref={(el) => { halos.current[i] = el }} position={[p.x, BODY.h + 0.6, p.z]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial map={halo} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0} />
            </mesh>
          </group>
        )
      })}
      <instancedMesh ref={fins} args={[undefined, undefined, GPU_COUNT * FINS]}>
        <boxGeometry args={[0.05, 0.16, BODY.d * 0.72]} />
        <meshStandardMaterial metalness={0.7} roughness={0.35} />
      </instancedMesh>
      <instancedMesh ref={kv} args={[undefined, undefined, GPU_COUNT * KV_MAX]}>
        <boxGeometry args={[0.82, 0.035, 1.15]} />
        <meshStandardMaterial color={BONE} roughness={0.55} emissive={BONE} emissiveIntensity={0.12} />
      </instancedMesh>
      <instancedMesh ref={packets} args={[undefined, undefined, sim.packets.length]}>
        <sphereGeometry args={[0.12, 14, 10]} />
        <meshBasicMaterial color={BONE} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={pulses} args={[undefined, undefined, sim.pulses.length]}>
        <torusGeometry args={[0.32, 0.018, 6, 32]} />
        <meshBasicMaterial color={SLATE_T} transparent opacity={0.85} toneMapped={false} />
      </instancedMesh>
      {/* gateway */}
      <group position={GATE}>
        <mesh castShadow>
          <boxGeometry args={[2.4, 0.26, 2.4]} />
          <meshStandardMaterial color="#22252c" metalness={0.75} roughness={0.3} />
        </mesh>
        <lineLoop position={[0, 0.135, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <edgesGeometry args={[new THREE.PlaneGeometry(1.7, 1.7)]} />
          <lineBasicMaterial color={EMBER_T} />
        </lineLoop>
        <mesh position={[0, 0.136, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.32, 0.36, 48]} />
          <meshBasicMaterial color={BONE} toneMapped={false} />
        </mesh>
      </group>
      {[candA, candB].map((r, j) => (
        <mesh key={j} ref={r} visible={false}>
          <octahedronGeometry args={[0.11, 0]} />
          <meshBasicMaterial color={j === 0 ? EMBER_T : BONE} toneMapped={false} />
        </mesh>
      ))}
      {beams.map((line, j) => <primitive key={j} object={line} />)}
    </group>
  )
}

function Frameloop({ active, reduced }: { active: boolean; reduced: boolean }) {
  const set = useThree((s) => s.setFrameloop)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    set(active && !reduced ? 'always' : 'demand')
    invalidate()
  }, [active, reduced, set, invalidate])
  return null
}

export default function ClusterScene({ sim, policy, reduced, tier, active }: Props) {
  return (
    <Canvas
      className="scene-canvas"
      dpr={tier === 'high' ? [1, 1.75] : [1, 1.25]}
      gl={{ antialias: tier === 'high', powerPreference: 'high-performance', alpha: true }}
      camera={{ position: cams.arrival.pos, fov: 38, near: 0.1, far: 80 }}
      shadows={tier === 'high'}
      frameloop="demand"
      aria-hidden="true"
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); window.dispatchEvent(new Event('tc-webgl-lost')) })
      }}
    >
      <Frameloop active={active} reduced={reduced} />
      <ambientLight intensity={0.45} />
      <hemisphereLight args={['#ECDBBA', '#191919', 0.35]} />
      <directionalLight position={[5, 9, 6]} intensity={2.2} color="#fff3e0" castShadow={tier === 'high'} shadow-mapSize={[1024, 1024]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} />
      <directionalLight position={[-6, 4, -6]} intensity={1.2} color="#8EA3C7" />
      <Rig policy={policy} reduced={reduced} />
      <Cluster sim={sim} policy={policy} reduced={reduced} />
    </Canvas>
  )
}
