import { evidenceText, type Evidence } from '../content/data'

export default function Ev({ k }: { k: Evidence }) {
  const t = evidenceText[k]
  return (
    <span className={`ev ev-${k}`} title={t.help} aria-label={`${t.label}: ${t.help}`}>
      {t.label}
    </span>
  )
}
