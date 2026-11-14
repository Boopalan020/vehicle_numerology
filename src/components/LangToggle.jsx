import { useLang } from '../lib/LangContext.jsx'

// Each language named in its own script, so a Tamil reader finds "தமிழ்"
// without reading English first.
const OPTIONS = [
  ['en', 'EN'],
  ['ta', 'தமிழ்'],
]

// Two forms, picked by the caller's breakpoint classes: the full "EN | தமிழ்"
// switch where there's room, and a single button naming the language you'd
// switch to where the header is tight (phones, the 400px desktop sidebar).
export function LangToggle({ fullClass = 'flex', singleClass = 'hidden' }) {
  const { lang, setLang, t } = useLang()
  const [otherCode, otherLabel] = OPTIONS.find(([code]) => code !== lang)
  return (
    <>
      <div className={`shrink-0 rounded-full border border-border-strong bg-surface p-[3px] ${fullClass}`} role="group" aria-label={t('language')}>
        {OPTIONS.map(([code, label]) => (
          <button
            key={code}
            type="button"
            lang={code}
            onClick={() => setLang(code)}
            aria-pressed={lang === code}
            className={`h-[38px] min-w-[52px] rounded-full px-3 text-[15px] ${
              lang === code ? 'bg-foreground font-bold text-background' : 'font-semibold text-foreground'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <button
        type="button"
        lang={otherCode}
        onClick={() => setLang(otherCode)}
        aria-label={`${t('language')}: ${otherLabel}`}
        className={`h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface px-2.5 text-[15px] font-bold ${singleClass}`}
      >
        {otherLabel}
      </button>
    </>
  )
}
