import { useEffect, useState } from 'react'
import './pwa.css'

/** Registers the service worker and offers a reload when a new version is ready. */
export default function PwaPrompt() {
  const [update, setUpdate] = useState<null | ((reload?: boolean) => Promise<void>)>(null)
  const [offlineReady, setOfflineReady] = useState(false)

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    let cancelled = false
    import('virtual:pwa-register').then(({ registerSW }) => {
      if (cancelled) return
      const updateSW = registerSW({
        onNeedRefresh: () => setUpdate(() => updateSW),
        onOfflineReady: () => { setOfflineReady(true); setTimeout(() => setOfflineReady(false), 5000) },
      })
    })
    return () => { cancelled = true }
  }, [])

  if (update)
    return (
      <div className="toast" role="status">
        <span>A new version of this site is ready.</span>
        <button className="btn btn-primary" onClick={() => update(true)}>Reload</button>
        <button className="btn btn-ghost" onClick={() => setUpdate(null)}>Later</button>
      </div>
    )
  if (offlineReady)
    return <div className="toast" role="status"><span>Saved for offline reading.</span></div>
  return null
}
