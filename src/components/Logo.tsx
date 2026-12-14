export function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path d="M16 2v7" stroke="#ECDBBA" strokeWidth="2" strokeLinecap="round" />
      <rect x="3" y="11" width="12" height="8" rx="1.5" fill="#2D4263" />
      <rect x="17" y="11" width="12" height="8" rx="1.5" fill="#C84B31" />
      <rect x="3" y="21" width="12" height="8" rx="1.5" fill="#2D4263" />
      <rect x="17" y="21" width="12" height="8" rx="1.5" fill="#2D4263" />
      <circle cx="16" cy="9" r="2.4" fill="#ECDBBA" />
    </svg>
  )
}

export default function Logo() {
  return (
    <span className="logo">
      <Mark />
      <span className="logo-word">ThermaCache</span>
    </span>
  )
}
