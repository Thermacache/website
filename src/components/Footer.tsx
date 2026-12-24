import { Link } from 'react-router'
import Logo from './Logo'
import InstallButton from './InstallButton'
import { GITHUB_URL } from '../content/data'
import './footer.css'

export default function Footer() {
  return (
    <footer className="foot">
      <div className="wrap foot-grid">
        <div>
          <Logo />
          <p className="muted foot-line">A Layer-7 inference gateway for GPU clouds, enterprise AI platforms and AI labs.</p>
        </div>
        <nav aria-label="Footer">
          <h2 className="foot-h">Site</h2>
          <Link to="/#problem">Problem</Link>
          <Link to="/#how">How it works</Link>
          <Link to="/#evidence">Evidence</Link>
          <Link to="/technology">Technology</Link>
          <Link to="/pilot">Pilot programme</Link>
        </nav>
        <div>
          <h2 className="foot-h">Elsewhere</h2>
          <a href={GITHUB_URL} target="_blank" rel="noreferrer">GitHub</a>
          <Link to="/pilot">Contact</Link>
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms of Use</Link>
          <InstallButton />
        </div>
      </div>
      <div className="wrap foot-base muted">
        <span>© {new Date().getFullYear()} ThermaCache AI</span>
        <span>Still in development: v0.1.0-alpha planned for Q1 2027. Prototype results are labelled by evidence type. Nothing here is a production benchmark.</span>
      </div>
    </footer>
  )
}
