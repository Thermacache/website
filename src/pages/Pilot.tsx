import { pilotSteps } from '../content/data'
import PilotForm from '../components/PilotForm'
import './pages.css'

export default function Pilot() {
  return (
    <>
      <header className="band page-head">
        <div className="wrap pilot-grid">
          <div>
            <p className="kicker">Pilot programme</p>
            <h1>Run ThermaCache on 2 to 8 of your GPUs for 14 days.</h1>
            <p className="lede">For teams running vLLM or SGLang in production or staging. We measure your real cache hit rate before any price is discussed.</p>
            <ol className="pilot-steps">
              {pilotSteps.map((s, i) => (
                <li key={s.title}><span>{i + 1}</span><div><b>{s.title}</b><p className="muted">{s.body}</p></div></li>
              ))}
            </ol>
          </div>
          <PilotForm />
        </div>
      </header>
    </>
  )
}
