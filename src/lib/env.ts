export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

/** Rough device tier for the 3D scene. */
export function deviceTier(): 'high' | 'low' {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  if (nav.connection?.saveData) return 'low'
  if ((nav.deviceMemory ?? 8) <= 4) return 'low'
  if ((nav.hardwareConcurrency ?? 8) <= 4) return 'low'
  if (window.innerWidth < 760) return 'low'
  return 'high'
}
