import { Link, useLocation } from 'react-router'
import './devnotice.css'

export default function DevNotice() {
  if (useLocation().pathname === '/pilot') return null
  return (
    <aside className="devnote" aria-label="Development status">
      <div className="wrap devnote-in">
        <span className="devnote-tag">In development</span>
        <p>ThermaCache is in active development. The only results on this site are from real GPU tests. Full details are in the thermacache-results repository on GitHub.</p>
        <Link to="/pilot">Register early-access interest</Link>
      </div>
    </aside>
  )
}
