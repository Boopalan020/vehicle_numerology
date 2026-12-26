import { formatNumber } from '../lib/numerology.js'
import { useLang } from '../lib/LangContext.jsx'
import { PlateNumber } from './Plate.jsx'
import { Verdict } from './Verdict.jsx'
import { FancyTag } from './FancyTag.jsx'
import { AvailableTag } from './Available.jsx'
import { HeartIcon } from './Wishlist.jsx'

// One result: the number as a plate first, then the verdict in words, the
// chart's own band name and total underneath. The ♡ save button is always
// visible — hover-only controls don't exist on touch screens.
export function ResultRow({ result, selected, saved, available, onSelect, onSave }) {
  const { t, bandLabel } = useLang()
  const number = formatNumber(result.number)
  return (
    <li
      className={`flex items-center gap-3 border-b border-border px-3 py-2.5 last:border-b-0 sm:gap-4 sm:px-4 ${
        selected ? 'bg-selected' : 'bg-surface'
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect(result)}
        aria-current={selected ? 'true' : undefined}
        className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 rounded-lg text-left sm:gap-x-4"
      >
        <PlateNumber number={result.number} />
        <span className="flex min-w-0 flex-1 basis-28 flex-col">
          {/* Availability sits beside the verdict so it fits on a phone row. */}
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <Verdict band={result.band} className="text-[17px]" />
            {available && <AvailableTag />}
          </span>
          {/* Wraps rather than cuts off; with enlarged text the block drops below the plate. */}
          <span className="text-sm text-muted">{t('subLine', bandLabel(result.band), result.total)}</span>
        </span>
        <FancyTag fancy={result.fancy} className="hidden min-[400px]:inline" />
      </button>
      <button
        type="button"
        onClick={() => onSave(result)}
        aria-label={saved ? t('savedLabel', number) : t('save', number)}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-border-strong text-foreground"
      >
        <HeartIcon filled={saved} />
      </button>
    </li>
  )
}
