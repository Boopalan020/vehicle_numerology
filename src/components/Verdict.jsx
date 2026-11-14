import { bandColorVar, bandTintVar } from '../lib/bandColor.js'
import { useLang } from '../lib/LangContext.jsx'
import { VERDICT_ICON_PATHS } from '../lib/verdictIcons.js'

export function VerdictIcon({ bandKey, size = 15 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d={VERDICT_ICON_PATHS[bandKey]} />
    </svg>
  )
}

// "✓ Lucky" in the band colour. `pill` adds the tinted background used in
// the "why" panel; rows use the bare word.
export function Verdict({ band, pill = false, className = '' }) {
  const { verdict } = useLang()
  const color = bandColorVar(band.key)
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-bold ${pill ? 'rounded-full px-3.5 py-1' : ''} ${className}`}
      style={{ color, background: pill ? bandTintVar(band.key, 12) : undefined }}
    >
      <VerdictIcon bandKey={band.key} size={pill ? 18 : 15} />
      {verdict(band)}
    </span>
  )
}
