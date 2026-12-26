import { useLang } from '../lib/LangContext.jsx'
import { linkProps } from '../lib/useRoute.js'
import { HeartIcon } from './Wishlist.jsx'
import { ThemeToggle } from './ThemeToggle.jsx'
import { LangToggle } from './LangToggle.jsx'

function InfoIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="10" cy="10" r="7.5" />
      <path d="M10 9v5M10 6.2v.1" />
    </svg>
  )
}

// Tailwind only sees whole class names, so each layout's breakpoints are
// spelled out. "sidebar": the checker's header, which sits in a 400px column
// from 1200px up — labels show only between 640px and 1200px. "wide": the
// About page's full-width header — labels from 640px up.
const LAYOUTS = {
  sidebar: { label: 'hidden sm:inline lg:hidden', langFull: 'hidden sm:flex lg:hidden', langSingle: 'flex sm:hidden lg:flex' },
  wide: { label: 'hidden sm:inline', langFull: 'hidden sm:flex', langSingle: 'flex sm:hidden' },
}

const pill =
  'flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-border-strong px-2.5 font-bold sm:px-3'

export function HeaderActions({ layout = 'sidebar', showAbout, navigate, wishlistCount, onWishlists }) {
  const { t } = useLang()
  const about = t('about')
  const c = LAYOUTS[layout]
  return (
    <div className={`flex flex-wrap items-center gap-1 sm:gap-2 ${layout === 'sidebar' ? 'lg:gap-1' : ''}`}>
      <button type="button" onClick={onWishlists} aria-label={t('wishlistsCount', wishlistCount)} title={t('wishlists')} className={pill}>
        <HeartIcon filled={wishlistCount > 0} size={18} />
        <span className={c.label}>{t('wishlists')}</span>
        {/* The count drops on the narrowest phones; the filled heart still says “you have lists”. */}
        {wishlistCount > 0 && <span className="max-[359px]:hidden">{wishlistCount}</span>}
      </button>
      {showAbout && (
        <a {...linkProps(navigate, 'about')} aria-label={about.buttonLabel} title={about.buttonLabel} className={pill}>
          <InfoIcon />
          <span className={c.label}>{about.button}</span>
        </a>
      )}
      <ThemeToggle />
      <LangToggle fullClass={c.langFull} singleClass={c.langSingle} />
    </div>
  )
}
