import { Link } from 'react-router'
import './pages.css'

export default function NotFound() {
  return (
    <section className="band page-head" style={{ minHeight: '70vh' }}>
      <div className="wrap">
        <p className="kicker">404</p>
        <h1>This route has no GPU behind it.</h1>
        <p className="lede">The page you asked for does not exist or has moved.</p>
        <div className="cta-row" style={{ marginTop: 24 }}>
          <Link to="/" className="btn btn-primary">Go to the home page</Link>
          <Link to="/technology" className="btn btn-ghost">Technology</Link>
        </div>
      </div>
    </section>
  )
}
