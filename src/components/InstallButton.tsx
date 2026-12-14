import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

/** Shows "Install app" only when the browser has offered installation. */
export default function InstallButton() {
  const [evt, setEvt] = useState<BIPEvent | null>(null)
  useEffect(() => {
    const on = (e: Event) => { e.preventDefault(); setEvt(e as BIPEvent) }
    const done = () => setEvt(null)
    window.addEventListener('beforeinstallprompt', on)
    window.addEventListener('appinstalled', done)
    return () => { window.removeEventListener('beforeinstallprompt', on); window.removeEventListener('appinstalled', done) }
  }, [])
  if (!evt) return null
  return (
    <button className="linklike" onClick={async () => { await evt.prompt(); await evt.userChoice; setEvt(null) }}>
      <Download aria-hidden="true" /> Install app
    </button>
  )
}
