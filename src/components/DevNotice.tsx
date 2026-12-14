import { Link, useLocation } from 'react-router'
import './devnotice.css'

export default function DevNotice() {
  if (useLocation().pathname === '/pilot') return null
  return (
    <aside className="devnote" aria-label="Development status">
      <div className="wrap devnote-in">
        <span className="devnote-tag">In development</span>
        <p>ThermaCache is in active development. Figures marked Target or Simulated are not yet measured; v0.1.0-alpha is planned for Q1 2027.</p>
        <Link to="/pilot">Register early-access interest</Link>
      </div>
    </aside>
  )
}
