import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { formatNumber, spacedSeries, summarize } from '../lib/numerology.js'
import {
  NAME_MAX,
  PRIORITIES,
  groupByPriority,
  groupKey,
  hasCustomOrder,
  hasPriorities,
  listResults,
  priorityIn,
  recentFirst,
  removedEntry,
  summarizeList,
} from '../lib/wishlist.js'
import { IMAGE_PAGE_SIZE, chunk, priorityDots } from '../lib/exportWishlist.js'
import { useLang } from '../lib/LangContext.jsx'
import { useEscape } from '../lib/useEscape.js'
import { useFocusTrap } from '../lib/useFocusTrap.js'
import { FullPlate } from './Plate.jsx'
import { Verdict } from './Verdict.jsx'
import { FancyTag } from './FancyTag.jsx'
import { AvailableTag } from './Available.jsx'
import { Sheet, sheetButton, sheetPrimary } from './Sheet.jsx'
import { VerdictBar } from './ResultsSummary.jsx'

// The drag-and-drop code loads only when someone taps Arrange.
const ArrangeGroup = lazy(() => import('./ArrangeGroup.jsx'))

export function HeartIcon({ filled, size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill={filled ? 'var(--danger)' : 'none'}
      stroke={filled ? 'var(--danger)' : 'currentColor'}
      strokeWidth="1.7"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 16.5s-6.5-4-6.5-8.6A3.4 3.4 0 0 1 10 5.6a3.4 3.4 0 0 1 6.5 2.3c0 4.6-6.5 8.6-6.5 8.6z" />
    </svg>
  )
}

const plateText = (p) => `${spacedSeries(p.series)} ${formatNumber(p.number)}`

// High · Medium · Low as three toggle buttons; tapping the chosen one clears
// it. tone="dark" for the save message, which sits on the dark ink colour.
export function PriorityPicker({ value, onChange, tone = 'light', labelId }) {
  const { t } = useLang()
  const levels = t('priorityLevels')
  const base = 'min-h-11 min-w-0 flex-1 rounded-xl px-2 text-[15px] font-bold whitespace-nowrap'
  const look =
    tone === 'dark'
      ? (on) => (on ? 'bg-accent text-accent-foreground' : 'border border-background/40 text-background')
      : (on) => (on ? 'bg-foreground text-background' : 'border border-border-strong text-foreground')
  return (
    <div role="group" aria-labelledby={labelId} className="flex min-w-0 flex-1 basis-56 gap-1.5">
      {PRIORITIES.map((p) => (
        <button
          key={p}
          type="button"
          aria-pressed={value === p}
          onClick={() => onChange(value === p ? null : p)}
          className={`${base} ${look(value === p)}`}
        >
          {levels[p]}
        </button>
      ))}
    </div>
  )
}

// Compact picker for a row in a list. It's a real <select>, so a phone opens
// its own chooser; the visible pill shows the dots and the level.
function PrioritySelect({ value, onChange, plate }) {
  const { t } = useLang()
  const levels = t('priorityLevels')
  return (
    <label
      className={`relative inline-flex min-h-11 items-center rounded-full border pr-8 pl-3 text-[15px] font-bold focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-foreground ${value ? 'border-border-strong text-foreground' : 'border-dashed border-border-strong text-muted'}`}
    >
      <span aria-hidden="true" className="pointer-events-none flex items-center gap-1.5">
        <span className="tracking-[0.08em]">{priorityDots(value)}</span>
        {value ? levels[value] : t('prioritySet')}
      </span>
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
        aria-label={t('priorityFor', plateText(plate))}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        {PRIORITIES.map((p) => (
          <option key={p} value={p}>
            {priorityDots(p)} {levels[p]}
          </option>
        ))}
        <option value="">{t('priorityNone')}</option>
      </select>
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="pointer-events-none absolute right-3">
        <path d="M3 4.5l3 3 3-3" />
      </svg>
    </label>
  )
}

function NameField({ value, onChange, inputRef, label }) {
  const { t } = useLang()
  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-semibold">{label}</span>
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={NAME_MAX}
        placeholder={t('namePlaceholder')}
        autoComplete="off"
        className="min-h-12 rounded-xl border border-input-border bg-background px-3.5 text-[17px] text-foreground placeholder:text-muted focus:border-foreground"
      />
    </label>
  )
}

// First save: name the first wishlist. After that: tick the lists this plate
// belongs in (each tick saves or removes straight away), or start a new one.
export function SaveSheet({ plate, wishlists, onClose }) {
  const { t } = useLang()
  const firstTime = wishlists.lists.length === 0
  const [name, setName] = useState('')
  const [adding, setAdding] = useState(firstTime)
  const inputRef = useRef(null)
  const doneRef = useRef(null)
  const inLists = wishlists.listsWith(plate)
  // Starts from the priority it already has in a list, if any.
  const [priority, setPriority] = useState(() => {
    const first = wishlists.lists.find((l) => inLists.includes(l.id))
    return priorityIn(first, plate)
  })

  useEffect(() => {
    if (adding) inputRef.current?.focus()
  }, [adding])

  function choosePriority(p) {
    setPriority(p)
    for (const id of inLists) wishlists.setPriority(id, plate, p)
  }

  function create(e) {
    e.preventDefault()
    if (!name.trim()) return
    wishlists.create(name, { ...plate, priority })
    if (firstTime) onClose('created', name.trim())
    else {
      setName('')
      setAdding(false)
    }
  }

  return (
    <Sheet labelledBy="save-title" onClose={() => onClose()} initialFocus={firstTime ? inputRef : doneRef}>
      <h2 id="save-title" className="m-0 text-[21px] leading-tight font-extrabold">
        {firstTime ? t('saveTitle', plateText(plate)) : t('saveToTitle', plateText(plate))}
      </h2>

      {!firstTime && (
        <ul className="m-0 flex list-none flex-col p-0">
          {wishlists.lists.map((l) => {
            const on = inLists.includes(l.id)
            return (
              <li key={l.id} className="border-b border-border last:border-b-0">
                <label className="flex min-h-13 cursor-pointer items-center gap-3 py-1.5">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => (on ? wishlists.remove(l.id, plate) : wishlists.add(l.id, { ...plate, priority }))}
                    className="h-5 w-5 shrink-0 accent-[var(--foreground)]"
                  />
                  <span className="min-w-0 flex-1 truncate text-[17px] font-semibold">{l.name}</span>
                  <span className="shrink-0 text-sm text-muted">{t('savedCount', l.items.length)}</span>
                </label>
              </li>
            )
          })}
        </ul>
      )}

      <div className="flex flex-col gap-1.5">
        <span id="save-priority" className="font-semibold">
          {t('priority')}
          {!firstTime && <span className="font-normal text-muted"> · {t('priorityHint')}</span>}
        </span>
        <PriorityPicker value={priority} onChange={choosePriority} labelId="save-priority" />
      </div>

      {adding ? (
        <form onSubmit={create} className="flex flex-col gap-3">
          <NameField value={name} onChange={setName} inputRef={inputRef} label={firstTime ? t('nameWishlist') : t('newWishlist')} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => (firstTime ? onClose() : setAdding(false))} className={sheetButton}>
              {t('cancel')}
            </button>
            <button type="submit" disabled={!name.trim()} className={sheetPrimary}>
              {firstTime ? t('saveAction') : t('create')}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => setAdding(true)} className={`${sheetButton} border-dashed`}>
            + {t('newWishlist')}
          </button>
          <button ref={doneRef} type="button" onClick={() => onClose()} className={sheetPrimary}>
            {t('done')}
          </button>
        </div>
      )}
    </Sheet>
  )
}

// "♥ Saved to “Dad's Innova”  Change", with High · Medium · Low underneath —
// confirms a one-tap save, then fades. It stays while a finger, the mouse or
// the keyboard is on it, and closes soon after a priority is picked.
export function SavedToast({ toast, priority, onPriority, onChange, onOpen, onDismiss }) {
  const { t } = useLang()
  const [holding, setHolding] = useState(false)
  const [picked, setPicked] = useState(false)
  useEffect(() => {
    setPicked(false)
    setHolding(false)
  }, [toast])
  useEffect(() => {
    if (!toast || holding) return
    const id = setTimeout(onDismiss, picked ? 1500 : 6000)
    return () => clearTimeout(id)
  }, [toast, onDismiss, holding, picked, priority])

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[45] flex justify-center px-4">
      {toast && (
        <div
          onPointerEnter={(e) => e.pointerType === 'mouse' && setHolding(true)}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setHolding(false)}
          onPointerDown={() => setHolding(true)}
          onFocus={() => setHolding(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setHolding(false)
          }}
          className="pointer-events-auto flex w-full max-w-md min-w-0 flex-col gap-1.5 rounded-2xl bg-foreground py-2 pr-2 pl-4 text-background shadow-[0_8px_24px_rgba(22,24,29,0.25)]"
        >
          <div className="flex min-w-0 items-center gap-3">
          <HeartIcon filled size={18} />
          <span className="min-w-0 truncate font-semibold">
            {t('savedToastParts')[0]}
            <button
              type="button"
              onClick={onOpen}
              aria-label={t('openList', toast.name)}
              className="min-h-11 font-extrabold underline underline-offset-4"
            >
              “{toast.name}”
            </button>
            {t('savedToastParts')[1]}
          </span>
          <button
            type="button"
            onClick={onChange}
            className="h-11 shrink-0 rounded-xl bg-accent px-4 font-extrabold text-accent-foreground"
          >
            {t('change')}
          </button>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 pb-1">
            <span id="toast-priority" className="shrink-0 text-sm font-semibold opacity-80">
              {t('priority')}
            </span>
            <PriorityPicker
              tone="dark"
              value={priority}
              labelId="toast-priority"
              onChange={(p) => {
                onPriority(p)
                setPicked(true)
                setHolding(false)
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function BackButton({ onClick, buttonRef }) {
  const { t } = useLang()
  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onClick}
      aria-label={t('back')}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-border-strong"
    >
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M11 3L5 9l6 6" />
      </svg>
    </button>
  )
}

const topBar = 'sticky top-0 z-10 flex items-center gap-3 border-b border-border bg-background px-4 py-3'

// Step 1: names only. Each card shows the summary and the verdict colour bar,
// so the lists can be told apart without showing any numbers.
function ListCard({ list, availableBySeries, onOpen }) {
  const { t } = useLang()
  const results = useMemo(() => listResults(list), [list])
  const summary = summarizeList(results, availableBySeries)
  const counts = useMemo(() => summarize(results), [results])
  return (
    <li>
      <button
        type="button"
        data-list={list.id}
        onClick={() => onOpen(list.id)}
        className="flex w-full flex-col gap-2 rounded-2xl border border-border bg-surface p-4 text-left hover:border-border-strong"
      >
        <span className="flex w-full items-start justify-between gap-3">
          <span className="min-w-0 text-[19px] leading-tight font-extrabold break-words">{list.name}</span>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 shrink-0 text-muted">
            <path d="M7 3l6 6-6 6" />
          </svg>
        </span>
        <span className="text-[15px] text-muted">{results.length ? t('listSummary', summary) : t('listEmpty')}</span>
        {results.length > 0 && <VerdictBar counts={counts} />}
      </button>
    </li>
  )
}

function NewListForm({ wishlists }) {
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const inputRef = useRef(null)
  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={`${sheetButton} self-start border-dashed`}>
        + {t('newWishlist')}
      </button>
    )
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!name.trim()) return
        wishlists.create(name, null)
        setName('')
        setOpen(false)
      }}
      className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4"
    >
      <NameField value={name} onChange={setName} inputRef={inputRef} label={t('newWishlist')} />
      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => setOpen(false)} className={sheetButton}>
          {t('cancel')}
        </button>
        <button type="submit" disabled={!name.trim()} className={sheetPrimary}>
          {t('create')}
        </button>
      </div>
    </form>
  )
}

// Step 2: one list's numbers. ⋯ holds Rename and Delete; Export is the one
// big action, kept in view at the bottom.
function ListDetail({ list, availableBySeries, wishlists, onBack, onSelect, onExport }) {
  const { t } = useLang()
  const [mode, setMode] = useState(null) // null | 'menu' | 'rename' | 'delete'
  // The number just removed with ♥, kept for a few seconds so it can be undone.
  const [removed, setRemoved] = useState(null) // { entry, name }
  const undoRef = useRef(null)
  useEffect(() => {
    if (!removed) return
    undoRef.current?.focus({ preventScroll: true })
    const id = setTimeout(() => setRemoved(null), 10000)
    return () => clearTimeout(id)
  }, [removed])
  function removeNumber(r) {
    setRemoved({ entry: removedEntry(list, r), name: plateText(r) })
    wishlists.remove(list.id, r)
  }
  const [name, setName] = useState(list.name)
  const backRef = useRef(null)
  const renameRef = useRef(null)
  const results = useMemo(() => listResults(list), [list])
  const summary = summarizeList(results, availableBySeries)
  const isAvailable = (r) => !!availableBySeries[r.series]?.numbers?.includes(r.number)
  // Headings only once the list uses priorities; until then it looks as before.
  const grouped = hasPriorities(list)
  const groups = grouped ? groupByPriority(results) : [{ priority: null, results }]
  // The one group being arranged ("1", "2", "3" or "none"); Escape and the
  // phone's back button leave Arrange before they leave the list.
  const [arranging, setArranging] = useState(null)
  useEscape(arranging !== null, () => setArranging(null))

  useEffect(() => {
    backRef.current?.focus()
  }, [])
  useEffect(() => {
    if (mode === 'rename') renameRef.current?.select()
  }, [mode])

  return (
    <>
      <div className={topBar}>
        <BackButton onClick={onBack} buttonRef={backRef} />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 id="wishlists-title" className="m-0 text-[21px] leading-tight font-extrabold break-words">
            {list.name}
          </h2>
          {results.length > 0 && <span className="text-sm text-muted">{t('listSummary', summary)}</span>}
        </div>
        <button
          type="button"
          onClick={() => setMode(mode === 'menu' ? null : 'menu')}
          aria-expanded={mode === 'menu'}
          aria-label={t('listActions', list.name)}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-border-strong text-xl leading-none font-bold"
        >
          ⋯
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-4 px-4 py-4 sm:px-6">
        {mode === 'menu' && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setName(list.name)
                setMode('rename')
              }}
              className={sheetButton}
            >
              {t('rename')}
            </button>
            <button type="button" onClick={() => setMode('delete')} className={`${sheetButton} text-danger`}>
              {t('deleteList')}
            </button>
          </div>
        )}
        {mode === 'rename' && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              wishlists.rename(list.id, name)
              setMode(null)
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <label className="min-w-0 flex-1 basis-48">
              <span className="sr-only">{t('rename')}</span>
              <input
                ref={renameRef}
                value={name}
                maxLength={NAME_MAX}
                onChange={(e) => setName(e.target.value)}
                autoComplete="off"
                className="min-h-11 w-full rounded-xl border border-input-border bg-surface px-3 text-lg font-bold text-foreground focus:border-foreground"
              />
            </label>
            <button type="button" onClick={() => setMode(null)} className={sheetButton}>
              {t('cancel')}
            </button>
            <button type="submit" disabled={!name.trim()} className={sheetPrimary}>
              {t('saveAction')}
            </button>
          </form>
        )}
        {mode === 'delete' && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-selected p-3">
            <span className="basis-full font-semibold">{t('deleteConfirm', list.name)}</span>
            <button
              type="button"
              onClick={() => {
                onBack()
                wishlists.removeList(list.id)
              }}
              className={`${sheetButton} border-danger text-danger`}
            >
              {t('deleteYes')}
            </button>
            <button type="button" onClick={() => setMode(null)} className={sheetButton}>
              {t('keep')}
            </button>
          </div>
        )}

        {results.length === 0 ? (
          <p className="m-0 max-w-md text-[17px] text-muted">{t('listEmptyHint')}</p>
        ) : (
          groups.map((g) => (
          <section key={g.priority ?? 'none'} aria-labelledby={grouped ? `group-${g.priority ?? 'none'}` : undefined} className="flex flex-col gap-2">
          {(grouped || g.results.length > 1) && (
            <div className="flex min-h-11 items-center justify-between gap-2">
              {grouped ? (
                <h3 id={`group-${g.priority ?? 'none'}`} className="m-0 flex min-w-0 flex-wrap items-center gap-x-2 text-[16px] font-extrabold">
                  <span aria-hidden="true" className="tracking-[0.08em]">{priorityDots(g.priority)}</span>
                  {t('priorityGroups')[g.priority ?? 'none']}
                  <span className="font-semibold text-muted">· {g.results.length}</span>
                </h3>
              ) : (
                <span />
              )}
              {g.results.length > 1 && (
                <span className="flex shrink-0 items-center gap-2">
                  <span className="text-sm text-muted max-[359px]:hidden">
                    {hasCustomOrder(list, groupKey(g.priority)) ? t('orderYours') : t('orderLuckiest')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setArranging(arranging === groupKey(g.priority) ? null : groupKey(g.priority))}
                    aria-label={arranging === groupKey(g.priority) ? undefined : t('arrangeLabel', grouped ? t('priorityGroups')[groupKey(g.priority)] : list.name)}
                    className={arranging === groupKey(g.priority) ? sheetPrimary : sheetButton}
                  >
                    {arranging === groupKey(g.priority) ? t('done') : t('arrange')}
                  </button>
                </span>
              )}
            </div>
          )}
          {arranging === groupKey(g.priority) ? (
            <Suspense fallback={<p className="m-0 text-muted">…</p>}>
              <ArrangeGroup
                results={g.results}
                custom={hasCustomOrder(list, groupKey(g.priority))}
                onChange={(keys) => wishlists.setGroupOrder(list.id, groupKey(g.priority), keys)}
                onReset={() => wishlists.resetGroupOrder(list.id, groupKey(g.priority))}
              />
            </Suspense>
          ) : (
          <ul className="m-0 list-none overflow-hidden rounded-2xl border border-border p-0">
            {g.results.map((r) => (
              <li key={`${r.series}:${r.number}`} className="flex items-center gap-2 border-b border-border bg-surface px-3 py-2.5 last:border-b-0">
                <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
                <button type="button" onClick={() => onSelect(r)} className="flex min-w-0 flex-col items-start gap-1.5 rounded-lg text-left">
                  <FullPlate series={r.series} number={r.number} small />
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <Verdict band={r.band} className="text-[16px]" />
                    {isAvailable(r) && <AvailableTag />}
                    <FancyTag fancy={r.fancy} />
                  </span>
                </button>
                <PrioritySelect value={r.priority} plate={r} onChange={(p) => wishlists.setPriority(list.id, r, p)} />
                </div>
                <button
                  type="button"
                  onClick={() => removeNumber(r)}
                  aria-label={t('removeFrom', `${spacedSeries(r.series)} ${formatNumber(r.number)}`, list.name)}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-border-strong"
                >
                  <HeartIcon filled />
                </button>
              </li>
            ))}
          </ul>
          )}
          </section>
          ))
        )}
      </div>

      <div className={`sticky bottom-0 flex flex-col gap-3 bg-background ${results.length > 0 || removed ? 'border-t border-border px-4 py-3 sm:px-6' : ''}`}>
        <div aria-live="polite">
          {removed && (
            <div className="flex items-center justify-between gap-3 rounded-xl bg-foreground py-1.5 pr-1.5 pl-4 text-background">
              <span className="min-w-0 truncate font-semibold">{t('removedNumber', removed.name)}</span>
              <button
                ref={undoRef}
                type="button"
                onClick={() => {
                  wishlists.restore(list.id, removed.entry)
                  setRemoved(null)
                  backRef.current?.focus({ preventScroll: true })
                }}
                className="h-11 shrink-0 rounded-xl bg-accent px-4 font-extrabold text-accent-foreground"
              >
                {t('undo')}
              </button>
            </div>
          )}
        </div>
        {results.length > 0 && (
          <button
            type="button"
            onClick={() => onExport(list)}
            className="min-h-12 w-full rounded-xl bg-accent text-[17px] font-extrabold text-accent-foreground"
          >
            {t('exportThisList')}
          </button>
        )}
      </div>
    </>
  )
}

// Full page on phones, a drawer on the right from 1200px. Two steps: the
// names of your wishlists, then the numbers of the one you tap. ←, Escape
// and the phone's back button each step out one level.
export function WishlistsView({ wishlists, availableBySeries, initialListId = null, onClose, onSelect, onExport }) {
  const { t } = useLang()
  const [openId, setOpenId] = useState(initialListId)
  const backRef = useRef(null)
  const boxRef = useRef(null)
  useFocusTrap(boxRef)
  const lastOpened = useRef(initialListId)
  const openList = wishlists.lists.find((l) => l.id === openId) ?? null
  const lists = recentFirst(wishlists.lists)

  useEscape(true, onClose)
  useEscape(openList !== null, () => setOpenId(null))

  // Focus: the back button on the names list, or — coming back from a list —
  // that list's card, so keyboard users keep their place.
  useEffect(() => {
    if (openList) return
    const card = lastOpened.current && document.querySelector(`[data-list="${lastOpened.current}"]`)
    ;(card ?? backRef.current)?.focus()
  }, [openList])

  function open(id) {
    lastOpened.current = id
    setOpenId(id)
  }

  return (
    <div ref={boxRef} className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="wishlists-title">
      <div className="absolute inset-0 hidden bg-black/45 lg:block" onClick={onClose} />
      <div className="relative z-10 flex h-full w-full flex-col overflow-y-auto overscroll-contain bg-background lg:w-[520px] lg:border-l lg:border-border">
        {openList ? (
          <ListDetail
            key={openList.id}
            list={openList}
            availableBySeries={availableBySeries}
            wishlists={wishlists}
            onBack={() => setOpenId(null)}
            onSelect={onSelect}
            onExport={onExport}
          />
        ) : (
          <>
            <div className={topBar}>
              <BackButton onClick={onClose} buttonRef={backRef} />
              <h2 id="wishlists-title" className="m-0 text-[23px] font-extrabold">
                {t('wishlists')}
              </h2>
            </div>
            <div className="flex flex-col gap-4 px-4 py-5 sm:px-6">
              {lists.length === 0 ? (
                <p className="m-0 max-w-md text-[17px] text-muted">{t('wishlistEmpty')}</p>
              ) : (
                <ul className="m-0 flex list-none flex-col gap-3 p-0">
                  {lists.map((l) => (
                    <ListCard key={l.id} list={l} availableBySeries={availableBySeries} onOpen={open} />
                  ))}
                </ul>
              )}
              <NewListForm wishlists={wishlists} />
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// Image or PDF, with or without the working line.
export function ExportSheet({ list, onClose, onImage, onPdf }) {
  const { t } = useLang()
  const [format, setFormat] = useState('image')
  const [showWorking, setShowWorking] = useState(true)
  // Your order: priorities, or a group arranged by hand.
  const prioritised = hasPriorities(list) || hasCustomOrder(list)
  const [order, setOrder] = useState('priority') // 'priority' | 'best'
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const doneRef = useRef(null)
  const count = list.items.length
  const images = chunk(list.items, IMAGE_PAGE_SIZE).length

  async function run() {
    if (format === 'pdf') {
      onPdf(list, showWorking, order)
      onClose()
      return
    }
    setBusy(true)
    setFailed(false)
    try {
      await onImage(list, showWorking, order)
      onClose()
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  const option = (value, label, hint) => (
    <label className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border px-3.5 ${format === value ? 'border-2 border-foreground' : 'border-border-strong'}`}>
      <input type="radio" name="export-format" value={value} checked={format === value} onChange={() => setFormat(value)} className="h-5 w-5 accent-[var(--foreground)]" />
      <span className="flex flex-col leading-tight">
        <span className="text-[17px] font-bold">{label}</span>
        <span className="text-sm text-muted">{hint}</span>
      </span>
    </label>
  )

  return (
    <Sheet labelledBy="export-title" onClose={onClose} initialFocus={doneRef}>
      <h2 id="export-title" className="m-0 text-[21px] leading-tight font-extrabold">
        {t('exportTitle', list.name)}
      </h2>
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="sr-only">{t('exportList')}</legend>
        {option('image', t('exportImage'), t('exportImageHint'))}
        {option('pdf', t('exportPdf'), t('exportPdfHint'))}
      </fieldset>
      {prioritised && (
        <fieldset className="m-0 flex flex-wrap items-center gap-x-4 border-0 p-0">
          <legend className="sr-only">{t('exportOrder')}</legend>
          <span aria-hidden="true" className="font-semibold">{t('exportOrder')}</span>
          {[
            ['priority', t('exportOrderPriority')],
            ['best', t('exportOrderBest')],
          ].map(([value, label]) => (
            <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2">
              <input type="radio" name="export-order" value={value} checked={order === value} onChange={() => setOrder(value)} className="h-5 w-5 accent-[var(--foreground)]" />
              <span className="text-[15px] font-semibold">{label}</span>
            </label>
          ))}
        </fieldset>
      )}
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input type="checkbox" checked={showWorking} onChange={(e) => setShowWorking(e.target.checked)} className="h-5 w-5 accent-[var(--foreground)]" />
        <span className="text-[15px] font-semibold">{t('exportWorking')}</span>
      </label>
      <p role="status" className={`m-0 text-[15px] ${failed ? 'font-semibold text-danger' : 'text-muted'}`}>
        {failed ? t('exportFailed') : format === 'image' ? t('exportImageCount', count, images) : t('exportPdfNote')}
      </p>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className={sheetButton}>
          {t('cancel')}
        </button>
        <button ref={doneRef} type="button" onClick={run} disabled={busy} className={sheetPrimary}>
          {busy ? t('exporting') : t('exportList')}
        </button>
      </div>
    </Sheet>
  )
}
