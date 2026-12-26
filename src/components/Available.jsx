import { useEffect, useMemo, useRef, useState } from 'react'
import { formatNumber, spacedSeries } from '../lib/numerology.js'
import { isStale, mergeAvailable, parseAvailable } from '../lib/available.js'
import { useLang } from '../lib/LangContext.jsx'
import { timeAgo } from '../lib/timeAgo.js'
import { useEscape } from '../lib/useEscape.js'
import { useFocusTrap } from '../lib/useFocusTrap.js'

export function CheckIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 7.5l3 3 6-7" />
    </svg>
  )
}

// "✓ Available" — an ink outline, deliberately not green: green already means
// "lucky" in the verdict ramp, and availability says nothing about luck.
export function AvailableTag({ className = '' }) {
  const { t } = useLang()
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-foreground px-2 text-[13px] leading-6 font-bold whitespace-nowrap text-foreground ${className}`}
    >
      <CheckIcon size={12} />
      {t('available')}
    </span>
  )
}

const buttonClass =
  'min-h-11 rounded-full border border-border-strong bg-surface px-4 text-[15px] font-semibold text-foreground'

// Sits above the filters: invites a paste when there's no list for this
// series, otherwise says what the list covers, how old it is, and how many
// lucky numbers in this block are on it.
export function AvailablePanel({ series, entry, luckyAvailable, onAdd, onClear }) {
  const { t } = useLang()
  const [pasting, setPasting] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const numbers = entry?.numbers ?? []
  const has = numbers.length > 0
  const plate = spacedSeries(series)

  return (
    <section aria-label={t('availableTitle')} className="flex flex-col gap-2.5 rounded-2xl border border-border bg-surface p-4">
      {!has ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="m-0 min-w-0 flex-1 basis-64 text-[15px]">{t('availableEmpty', plate)}</p>
          <button type="button" onClick={() => setPasting(true)} className={`${buttonClass} border-foreground font-bold`}>
            {t('pasteNumbers')}
          </button>
        </div>
      ) : (
        <>
          <p className="m-0 flex items-start gap-2 text-[15px] leading-snug">
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-foreground text-background">
              <CheckIcon size={11} />
            </span>
            <span>
              {t('availableSummary', plate, numbers.length, formatNumber(Math.min(...numbers)), formatNumber(Math.max(...numbers)))}{' '}
              <b>{t('availableLucky', luckyAvailable)}</b>
            </span>
          </p>
          {isStale(entry.updatedAt) && (
            <p role="status" className="m-0 rounded-lg bg-selected px-3 py-2 text-sm font-semibold">
              {t('availableStale')}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <span className="basis-full text-sm text-muted sm:mr-auto sm:basis-auto">{t('availableUpdated', timeAgo(entry.updatedAt, t))}</span>
            {confirmClear ? (
              <>
                <span className="text-sm font-semibold">{t('clearConfirm')}</span>
                <button
                  type="button"
                  onClick={() => {
                    onClear()
                    setConfirmClear(false)
                  }}
                  className={`${buttonClass} border-danger text-danger`}
                >
                  {t('clearYes')}
                </button>
                <button type="button" onClick={() => setConfirmClear(false)} className={buttonClass}>
                  {t('clearNo')}
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => setConfirmClear(true)} className={`${buttonClass} text-muted`}>
                  {t('clearList')}
                </button>
                <button type="button" onClick={() => setPasting(true)} className={`${buttonClass} border-foreground font-bold`}>
                  {t('pasteMore')}
                </button>
              </>
            )}
          </div>
        </>
      )}

      {pasting && (
        <PasteSheet
          series={plate}
          existing={numbers}
          onCancel={() => setPasting(false)}
          onAdd={(parsed) => {
            onAdd(parsed)
            setPasting(false)
          }}
        />
      )}
    </section>
  )
}

// Bottom sheet on phones, a centred dialog from tablet up. Counts update as
// the viewer pastes, so they can see the paste was read before adding it.
function PasteSheet({ series, existing, onCancel, onAdd }) {
  const { t } = useLang()
  const [text, setText] = useState('')
  const areaRef = useRef(null)
  const boxRef = useRef(null)
  useFocusTrap(boxRef)
  const parsed = useMemo(() => parseAvailable(text), [text])
  const added = useMemo(() => mergeAvailable(existing, parsed.numbers).added, [existing, parsed])

  // Focus once on open — not on every re-render of the results behind it.
  useEffect(() => {
    areaRef.current?.focus()
  }, [])
  useEscape(true, onCancel)

  return (
    <div ref={boxRef} className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="paste-title">
      <div className="absolute inset-0 bg-black/45" onClick={onCancel} />
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (parsed.numbers.length) onAdd(parsed.numbers)
        }}
        className="relative z-10 flex max-h-[92vh] w-full flex-col gap-3.5 overflow-y-auto rounded-t-[22px] bg-surface px-5 pt-5 pb-6 sm:max-w-lg sm:rounded-2xl"
      >
        <h2 id="paste-title" className="m-0 text-[21px] leading-tight font-extrabold">
          {t('pasteTitle')}
        </h2>
        <p className="m-0 flex flex-wrap items-baseline gap-x-2 text-[15px]">
          <span className="text-muted">{t('pasteSeries')}</span>
          <span className="font-plate text-xl font-bold tracking-wide">{series}</span>
          <span className="text-sm text-muted">({t('pasteSeriesNote')})</span>
        </p>
        <p className="m-0 text-[15px] text-muted">{t('pasteHelp')}</p>
        <label className="flex flex-col gap-1.5">
          <span className="sr-only">{t('pasteLabel')}</span>
          <textarea
            ref={areaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={8}
            placeholder={'7721\n7730\n7739'}
            spellCheck={false}
            className="w-full resize-y rounded-xl border border-input-border bg-background p-3 font-plate text-lg text-foreground placeholder:text-muted focus:border-foreground focus:outline-none"
          />
        </label>
        <p role="status" aria-live="polite" className="m-0 min-h-6 text-[15px] font-semibold">
          {text.trim() ? (parsed.numbers.length ? t('pasteFound', parsed.numbers.length, added, parsed.skipped) : t('pasteNone')) : ''}
        </p>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} className={buttonClass}>
            {t('cancel')}
          </button>
          <button
            type="submit"
            disabled={!parsed.numbers.length}
            className="min-h-11 rounded-full bg-accent px-5 text-[15px] font-extrabold text-accent-foreground disabled:opacity-50"
          >
            {t('pasteAdd')}
          </button>
        </div>
      </form>
    </div>
  )
}
