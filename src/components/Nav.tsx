import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Menu, X } from 'lucide-react'
import GithubIcon from './GithubIcon'
import Logo from './Logo'
import * as m from 'motion/react-m'
import { AnimatePresence } from 'motion/react'
import { GITHUB_URL } from '../content/data'
import './nav.css'

const links = [
  { to: '/#problem', label: 'Problem' },
  { to: '/#how', label: 'How it works' },
  { to: '/#evidence', label: 'Evidence' },
  { to: '/#economics', label: 'Economics' },
  { to: '/#roadmap', label: 'Roadmap' },
  { to: '/technology', label: 'Technology' },
]

export default function Nav() {
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(false)
  const { pathname, hash } = useLocation()
  const btn = useRef<HTMLButtonElement>(null)
  const sheet = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const on = () => setSolid(window.scrollY > 24)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  useEffect(() => setOpen(false), [pathname, hash])

  useEffect(() => {
    if (!open) return
    document.body.style.overflow = 'hidden'
    sheet.current?.querySelector<HTMLElement>('a')?.focus()
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); btn.current?.focus() }
      if (e.key === 'Tab' && sheet.current) {
        const f = [...sheet.current.querySelectorAll<HTMLElement>('a,button')]
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    window.addEventListener('keydown', key)
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', key) }
  }, [open])

  return (
    <header className={`nav ${solid || open ? 'nav-solid' : ''}`}>
      <div className="nav-in">
        <Link to="/" className="nav-home" aria-label="ThermaCache AI home"><Logo /></Link>
        <nav aria-label="Main" className="nav-links">
          {links.map((l) => (
            <Link key={l.to} to={l.to} aria-current={pathname === l.to ? 'page' : undefined}>{l.label}</Link>
          ))}
        </nav>
        <div className="nav-actions">
          <a className="nav-icon" href={GITHUB_URL} target="_blank" rel="noreferrer" aria-label="ThermaCache on GitHub (opens in a new tab)"><GithubIcon /></a>
          <Link to="/pilot" className="btn btn-primary nav-cta">Request a pilot</Link>
          <button ref={btn} className="nav-menu" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen((o) => !o)}>
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <m.div
            id="mobile-menu"
            ref={sheet}
            className="sheet sheet-open"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.2, 0.7, 0.1, 1] }}
          >
            <nav aria-label="Mobile">
              {links.map((l) => <Link key={l.to} to={l.to}>{l.label}</Link>)}
              <a href={GITHUB_URL} target="_blank" rel="noreferrer">GitHub</a>
            </nav>
            <Link to="/pilot" className="btn btn-primary">Request a pilot</Link>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  )
}
