import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { compareBestFirst, firstBadPlateCell, formatNumber, isValidPlateSeries, spacedSeries, summarize } from './lib/numerology.js'
import { matchesFancyFilter, summarizeFancy } from './lib/fancy.js'
import { useLocalStorage } from './lib/useLocalStorage.js'
import { useNumerologyWorker } from './lib/useNumerologyWorker.js'
import { useIncrementalList } from './lib/useIncrementalList.js'
import { useLang } from './lib/LangContext.jsx'
import { PlateInput } from './components/PlateInput.jsx'
import { RangeFields } from './components/RangeFields.jsx'
import { HeaderActions } from './components/HeaderActions.jsx'
import { AboutPage } from './components/AboutPage.jsx'
import { Spinner } from './components/Spinner.jsx'
import { ResultsSummary } from './components/ResultsSummary.jsx'
import { ResultRow } from './components/ResultRow.jsx'
import { ScanGrid } from './components/ScanGrid.jsx'
import { DetailPanel, DetailSheet } from './components/DetailPanel.jsx'
import { HistoryPanel } from './components/HistoryPanel.jsx'
import { ScrollTopButton } from './components/ScrollTopButton.jsx'
import { linkProps, useRoute } from './lib/useRoute.js'
import { applyPageMeta } from './lib/pageMeta.js'
import { LoadMore } from './components/LoadMore.jsx'
import { AvailablePanel } from './components/Available.jsx'
import { mergeAvailable } from './lib/available.js'
import { useWishlists } from './lib/useWishlists.js'
import { hasCustomOrder, hasPriorities, listResults, priorityIn } from './lib/wishlist.js'
import { renderWishlistImages, shareOrDownload } from './lib/renderWishlistImage.js'
import { ExportSheet, SaveSheet, SavedToast, WishlistsView } from './components/Wishlist.jsx'
import { PrintWishlist } from './components/PrintWishlist.jsx'

const EMPTY_COUNTS = summarize([])
const EMPTY_FANCY_COUNTS = summarizeFancy([])
const HISTORY_LIMIT = 8
const RESULTS_PAGE_SIZE = 240

function Wordmark() {
  return (
    <span className="flex items-baseline gap-2">
      <span className="text-2xl font-extrabold">Enn</span>
      {/* Dropped on the narrowest phones so the header buttons fit. */}
      <span lang="ta" className="text-lg font-bold text-muted max-[359px]:hidden">
        எண்
      </span>
    </span>
  )
}

// "About Enn · Questions · Privacy" — a quiet second way into the About page.
function FooterLinks({ navigate, className = '' }) {
  const { t } = useLang()
  const about = t('about')
  const link = 'inline-flex min-h-11 items-center font-semibold text-muted underline-offset-4 hover:text-foreground hover:underline'
  return (
    <nav aria-label={about.buttonLabel} className={`flex flex-wrap items-center gap-x-1 text-[15px] ${className}`}>
      <a {...linkProps(navigate, 'about')} className={link}>
        {about.buttonLabel}
      </a>
      <span aria-hidden="true" className="text-muted">·</span>
      <a {...linkProps(navigate, 'about', 'faq')} className={link}>
        {about.footerFaq}
      </a>
      <span aria-hidden="true" className="text-muted">·</span>
      <a {...linkProps(navigate, 'about', 'privacy')} className={link}>
        {about.footerPrivacy}
      </a>
    </nav>
  )
}

function samePlateNumber(a, b) {
  return a.number === b.number && a.series === b.series
}

export default function App() {
  const { t, tError, lang } = useLang()
  const [route, navigate] = useRoute()
  useEffect(() => {
    applyPageMeta(route, lang)
  }, [route, lang])
  // Phones scroll the whole page, so coming back from About returns to the
  // same spot in the results. (About scrolls itself to the top or a section.)
  const checkerScroll = useRef(0)
  const prevRoute = useRef(route)
  const aboutOpener = useRef(null)
  // Focus follows the page: to About's title (or the section asked for), and
  // back to the link that opened it on return.
  useEffect(() => {
    if (route === 'home' && prevRoute.current === 'about') {
      window.scrollTo({ top: checkerScroll.current })
      aboutOpener.current?.focus({ preventScroll: true })
    } else if (route === 'about' && prevRoute.current === 'home') {
      const section = document.getElementById(`${window.location.hash.slice(1)}-heading`)
      ;(section ?? document.getElementById('about-title'))?.focus({ preventScroll: true })
    }
    prevRoute.current = route
  }, [route])
  const goTo = useCallback(
    (to, hash) => {
      if (to === 'about' && prevRoute.current === 'home') {
        checkerScroll.current = window.scrollY
        aboutOpener.current = document.activeElement
      }
      navigate(to, hash)
    },
    [navigate],
  )
  const [series, setSeries] = useState('TN09AB')
  const [range, setRange] = useState({ from: 9975, to: 9993 })
  const [errorCode, setErrorCode] = useState('')
  const [calculating, setCalculating] = useState(false)
  const toRef = useRef(null)
  const plateCells = useRef([])
  // The results' heading differs by screen size; only one is ever shown.
  const phoneHeading = useRef(null)
  const wideHeading = useRef(null)
  const [checkId, setCheckId] = useState(0)
  // Each check moves focus to the results: the form folds away on phones and
  // the Check button is disabled meanwhile, so focus would otherwise be lost.
  useEffect(() => {
    if (checkId === 0) return
    const heading = [phoneHeading.current, wideHeading.current].find((el) => el?.getClientRects().length)
    heading?.focus({ preventScroll: true })
  }, [checkId])
  const [results, setResults] = useState([])
  // What the current results were checked for — the form can be edited
  // without the results header changing under them.
  const [checked, setChecked] = useState(null)
  // Phones: once there are results the form folds into a one-line header;
  // "Change plate or numbers" opens it again above the results.
  const [editing, setEditing] = useState(true)
  const [bands, setBands] = useState([]) // verdict keys to show; empty = all
  const [fancyFilter, setFancyFilter] = useState(null) // null | 'all' | pattern key
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('best') // 'best' | 'number'
  const [view, setView] = useState('list') // 'list' | 'grid'
  const [selected, setSelected] = useState(null)
  const wishlists = useWishlists()
  const [saving, setSaving] = useState(null) // plate whose save sheet is open
  const [toast, setToast] = useState(null) // { name, listId, plate } after a save
  const [showWishlists, setShowWishlists] = useState(false)
  const [wishlistStart, setWishlistStart] = useState(null) // open straight into this list
  const [wishSelected, setWishSelected] = useState(null) // a number opened from a wishlist
  const [exporting, setExporting] = useState(null) // list in the export sheet
  const [printJob, setPrintJob] = useState(null) // PDF export being printed
  const [history, setHistory] = useLocalStorage('enn:history', [])
  // Numbers pasted from the Parivahan portal, per series: { TN52AH: { numbers, updatedAt } }.
  const [availableBySeries, setAvailableBySeries] = useLocalStorage('enn:available', {})
  const [availableOnly, setAvailableOnly] = useState(false)

  const calculate = useNumerologyWorker()

  // Runs on a Web Worker (design doc §7) so a large range — up to 9,999 rows
  // for 0001–9999 — never blocks the main thread. Results stream back in
  // chunks and get pushed into state as they arrive, so `calculating` reflects
  // real work instead of an artificial delay.
  function startCalculate(plateSeries, from, to) {
    const upperSeries = plateSeries.toUpperCase()
    setCalculating(true)
    setErrorCode('')
    setSelected(null)
    setBands([])
    setFancyFilter(null)
    setAvailableOnly(false)
    setResults([])
    setChecked({ series: upperSeries, from, to })
    setEditing(false)
    setCheckId((n) => n + 1)
    window.scrollTo({ top: 0 })

    let collected = []
    calculate(upperSeries, from, to, {
      onChunk: (chunk) => {
        collected = collected.concat(chunk)
        setResults(collected)
      },
      onDone: () => {
        setCalculating(false)
        setHistory((prev) =>
          [{ series: upperSeries, from, to, count: collected.length, timestamp: Date.now() }, ...prev].slice(
            0,
            HISTORY_LIMIT,
          ),
        )
      },
      onError: (code) => {
        setCalculating(false)
        setResults([])
        setChecked(null)
        setEditing(true)
        setErrorCode(code)
      },
    })
  }

  function handleCheck(e) {
    e.preventDefault()
    if (calculating) return
    if (!isValidPlateSeries(series)) {
      setErrorCode('INVALID_SERIES')
      plateCells.current[firstBadPlateCell(series)]?.focus()
      return
    }
    if (range.to < range.from) {
      setErrorCode('TO_BEFORE_FROM')
      toRef.current?.focus()
      toRef.current?.select()
      return
    }
    startCalculate(series, range.from, range.to)
  }

  function handleRestore(h) {
    setSeries(h.series)
    setRange({ from: h.from, to: h.to })
    startCalculate(h.series, h.from, h.to)
  }

  // ♡ on a number. The very first save asks for a wishlist name; a number
  // that's already saved opens the list picker; otherwise one tap saves to
  // the list used last, and the toast offers "Change".
  function handleSave(result) {
    const plate = { series: result.series, number: result.number }
    const target = wishlists.defaultList()
    setToast(null)
    if (!target || wishlists.isSaved(plate)) {
      setSaving(plate)
      return
    }
    wishlists.add(target.id, plate)
    setToast({ name: target.name, listId: target.id, plate })
  }

  function closeSave(reason, name) {
    if (reason === 'created') setToast({ name, listId: null, plate: saving })
    setSaving(null)
  }

  function savedNames(result) {
    const ids = wishlists.listsWith(result)
    return wishlists.lists.filter((l) => ids.includes(l.id)).map((l) => l.name)
  }

  // Once a list uses priorities or your own order, exports number the rows
  // 1, 2, 3; with priorities they also show a Priority column, and in your
  // order they get High / Medium / Low headings.
  function exportShape(list, order) {
    const prioritised = hasPriorities(list)
    return {
      results: listResults(list, order),
      ranked: prioritised || hasCustomOrder(list),
      showPriority: prioritised,
      grouped: prioritised && order === 'priority',
    }
  }

  async function exportImage(list, showWorking, order) {
    const files = await renderWishlistImages({ listName: list.name, ...exportShape(list, order), lang, showWorking, availableBySeries })
    await shareOrDownload(files, list.name)
  }

  function exportPdf(list, showWorking, order) {
    setPrintJob({ list, ...exportShape(list, order), showWorking, availableBySeries, now: Date.now() })
  }

  const dismissToast = useCallback(() => setToast(null), [])
  // A list just made from the save sheet isn't in the toast yet; it's the last-used one.
  const toastListId = toast ? (toast.listId ?? wishlists.defaultList()?.id ?? null) : null
  const closeWishlists = useCallback(() => setShowWishlists(false), [])
  function openWishlists() {
    setWishlistStart(null)
    setShowWishlists(true)
  }
  const closeWishDetail = useCallback(() => setWishSelected(null), [])
  const endPrint = useCallback(() => setPrintJob(null), [])

  const closeDetail = useCallback(() => setSelected(null), [])

  const counts = useMemo(() => (results.length ? summarize(results) : EMPTY_COUNTS), [results])
  const fancyCounts = useMemo(() => (results.length ? summarizeFancy(results) : EMPTY_FANCY_COUNTS), [results])

  const availableEntry = checked ? availableBySeries[checked.series] : undefined
  const availableSet = useMemo(() => new Set(availableEntry?.numbers ?? []), [availableEntry])
  const hasAvailable = availableSet.size > 0
  const isAvailable = useCallback((r) => availableSet.has(r.number), [availableSet])
  const availableCounts = useMemo(() => {
    let all = 0
    let lucky = 0
    for (const r of results) {
      if (!availableSet.has(r.number)) continue
      all++
      if (r.band.key === 'miga' || r.band.key === 'adhishtam') lucky++
    }
    return { all, lucky }
  }, [results, availableSet])
  // Clearing the list while filtering on it would leave an empty, unexplained screen.
  const availableFilterOn = availableOnly && hasAvailable

  function addAvailable(numbers) {
    const key = checked.series
    setAvailableBySeries((prev) => ({
      ...prev,
      [key]: { numbers: mergeAvailable(prev[key]?.numbers, numbers).numbers, updatedAt: Date.now() },
    }))
  }

  function clearAvailable() {
    const key = checked.series
    setAvailableBySeries((prev) => {
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  // Verdict, fancy pattern, availability and number search all narrow together (AND).
  const isMatch = useCallback(
    (r) =>
      (bands.length === 0 || bands.includes(r.band.key)) &&
      matchesFancyFilter(r.fancy, fancyFilter) &&
      (!availableFilterOn || availableSet.has(r.number)) &&
      (!search || formatNumber(r.number).includes(search)),
    [bands, fancyFilter, availableFilterOn, availableSet, search],
  )
  const visible = useMemo(() => {
    const list = results.filter(isMatch)
    return sort === 'best' ? list.sort(compareBestFirst) : list
  }, [results, isMatch, sort])
  // The list draws a page at a time; the grid draws itself in full.
  const page = useIncrementalList(visible, RESULTS_PAGE_SIZE)

  const rangeCount =
    Number.isInteger(range.from) && Number.isInteger(range.to) && range.to >= range.from ? range.to - range.from + 1 : null
  const hasResults = checked !== null
  const rangeError = errorCode === 'TO_BEFORE_FROM'

  const plateError = errorCode === 'INVALID_SERIES'

  function changeSeries(next) {
    setSeries(next)
    if (plateError) setErrorCode('')
  }

  function changeRange(next) {
    setRange(next)
    if (rangeError) setErrorCode('')
  }

  const form = (
    <form onSubmit={handleCheck} className="flex flex-col gap-5">
      {/* The Tamil tagline is about twice as long — one step down the scale keeps it to three lines. */}
      <h1 className={`m-0 leading-tight font-extrabold ${lang === 'ta' ? 'text-[1.5625rem]' : 'text-[1.9375rem]'}`}>{t('tagline')}</h1>
      <div className="flex flex-col gap-2">
        <span id="plate-label" className="font-semibold">
          {t('plateLabel')}
        </span>
        <div role="group" aria-labelledby="plate-label">
          <PlateInput value={series} onChange={changeSeries} errorId={plateError ? 'plate-error' : undefined} cellRefs={plateCells} />
        </div>
        {/* The error spells out the same format, so it takes the hint's place. */}
        {plateError ? (
          <p id="plate-error" role="alert" className="m-0 font-semibold text-danger">
            {tError(errorCode)}
          </p>
        ) : (
          <span className="text-sm text-muted">{t('plateFormatHint')}</span>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <span className="font-semibold">{t('rangeLabel')}</span>
        <RangeFields from={range.from} to={range.to} onChange={changeRange} errorId={rangeError ? 'range-error' : undefined} toRef={toRef} />
        {rangeError && (
          <p id="range-error" role="alert" className="m-0 font-semibold text-danger">
            {tError(errorCode)}
          </p>
        )}
        <span className="text-sm text-muted">{t('rangeHint')}</span>
      </div>
      <button
        type="submit"
        disabled={calculating}
        className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-xl font-extrabold text-accent-foreground disabled:opacity-60"
      >
        {calculating && <Spinner className="h-5 w-5" />}
        {calculating ? t('checking') : rangeCount ? t('checkCount', rangeCount) : t('checkNumbers')}
      </button>
      {errorCode && !rangeError && !plateError && (
        <p role="alert" className="m-0 font-semibold text-danger">
          {tError(errorCode)}
        </p>
      )}
    </form>
  )

  return (
    <>
      {/* Hidden, not unmounted, while About is open — results and filters survive the visit. */}
      <div className={`${route === 'about' ? 'hidden' : 'flex'} min-h-screen flex-col bg-background text-foreground lg:h-screen lg:flex-row lg:overflow-hidden`}>
        {/* Plate + range: the whole first screen on a phone, a fixed left column from 1200px. */}
        <aside className="flex flex-col gap-6 px-5 pt-4 pb-6 lg:w-[400px] lg:shrink-0 lg:overflow-y-auto lg:px-7 lg:pt-7">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <Wordmark />
            <HeaderActions
              showAbout
              navigate={goTo}
              wishlistCount={wishlists.lists.length}
              onWishlists={openWishlists}
            />
          </header>

          {hasResults && !editing && (
            <div className="flex items-center gap-3 rounded-2xl bg-surface p-3 lg:hidden">
              <button
                type="button"
                onClick={() => setEditing(true)}
                aria-label={t('changeNumbers')}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-border-strong"
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M11 3L5 9l6 6" />
                </svg>
              </button>
              {/* The page's h1 while the form, and its own h1, is folded away. */}
              <h1 ref={phoneHeading} tabIndex={-1} className="m-0 flex min-w-0 flex-col text-base font-normal">
                <span className="font-plate text-[22px] leading-tight font-bold tracking-wide">{spacedSeries(checked.series)}</span>
                <span className="text-sm text-muted">
                  {t('resultsFor', formatNumber(checked.from), formatNumber(checked.to), checked.to - checked.from + 1)}
                </span>
              </h1>
            </div>
          )}

          <div className={hasResults && !editing ? 'hidden lg:block' : ''}>{form}</div>

          <div className={`flex flex-col gap-4 lg:mt-auto ${hasResults && !editing ? 'hidden lg:flex' : ''}`}>
            <HistoryPanel history={history} onRestore={handleRestore} />
            <p className="m-0 text-sm text-muted">{t('privacyNote')}</p>
            <FooterLinks navigate={goTo} className="hidden lg:flex" />
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col px-4 pb-6 sm:px-5 lg:overflow-y-auto lg:py-7 lg:pr-7 lg:pl-1">
          {/* Always mounted, so screen readers hear the outcome when a check finishes. */}
          <p role="status" className="sr-only">
            {!calculating && results.length > 0 ? t('summaryGood', counts.miga + counts.adhishtam) : ''}
          </p>
          {!hasResults ? (
            <div className="hidden max-w-xl flex-col gap-2 rounded-2xl border border-dashed border-border-strong p-7 lg:flex">
              <h2 className="m-0 text-[25px] font-extrabold">{t('welcomeTitle')}</h2>
              <p className="m-0 text-[17px] text-muted">{t('welcomeBody')}</p>
            </div>
          ) : (
            <div className="flex max-w-3xl flex-col gap-4">
              <h2 ref={wideHeading} tabIndex={-1} className="m-0 hidden text-[15px] font-normal text-muted lg:block">
                <span className="font-plate text-lg font-bold tracking-wide text-foreground">{spacedSeries(checked.series)}</span>{' '}
                {t('resultsFor', formatNumber(checked.from), formatNumber(checked.to), checked.to - checked.from + 1)}
              </h2>

              {calculating && (
                <p className="m-0 flex items-center gap-2 text-muted">
                  <Spinner />
                  {results.length ? t('checkingCount', results.length) : t('checking')}
                </p>
              )}

              {results.length > 0 && !calculating && (
                <AvailablePanel
                  series={checked.series}
                  entry={availableEntry}
                  luckyAvailable={availableCounts.lucky}
                  onAdd={addAvailable}
                  onClear={clearAvailable}
                />
              )}

              {results.length > 0 && (
                <ResultsSummary
                  counts={counts}
                  fancyCounts={fancyCounts}
                  total={results.length}
                  bands={bands}
                  onBands={setBands}
                  fancyFilter={fancyFilter}
                  onFancyChange={setFancyFilter}
                  availableCount={hasAvailable ? availableCounts.all : null}
                  availableOn={availableFilterOn}
                  onAvailableChange={setAvailableOnly}
                  sort={sort}
                  onSort={setSort}
                  view={view}
                  onView={setView}
                  search={search}
                  onSearch={setSearch}
                />
              )}

              {results.length > 0 && view === 'grid' && (
                <>
                  <div className="hidden md:block">
                    <ScanGrid
                      results={results}
                      isMatch={isMatch}
                      isAvailable={hasAvailable ? isAvailable : null}
                      selected={selected}
                      onSelect={setSelected}
                    />
                  </div>
                  <p className="m-0 text-muted md:hidden">{t('gridPhone')}</p>
                </>
              )}

              {results.length > 0 && view === 'list' && (
                <>
                  {visible.length === 0 ? (
                    <p className="m-0 text-muted">{t('noMatch')}</p>
                  ) : (
                    <ul className="m-0 list-none overflow-hidden rounded-2xl border border-border p-0">
                      {page.visible.map((r) => (
                        <ResultRow
                          key={r.number}
                          result={r}
                          selected={selected !== null && samePlateNumber(selected, r)}
                          saved={wishlists.isSaved(r)}
                          available={availableSet.has(r.number)}
                          onSelect={setSelected}
                          onSave={handleSave}
                        />
                      ))}
                    </ul>
                  )}
                  {page.hasMore && <LoadMore shown={page.visible.length} total={page.total} onMore={page.showMore} />}
                </>
              )}
            </div>
          )}
        </main>

        <DetailPanel
          result={selected}
          onClose={closeDetail}
          savedNames={selected !== null ? savedNames(selected) : []}
          available={selected !== null && availableSet.has(selected.number)}
          onSave={handleSave}
        />
      </div>

      <DetailSheet
        result={route === 'home' ? selected : null}
        onClose={closeDetail}
        savedNames={selected !== null ? savedNames(selected) : []}
          available={selected !== null && availableSet.has(selected.number)}
        onSave={handleSave}
      />
      {showWishlists && (
        <WishlistsView
          initialListId={wishlistStart}
          wishlists={wishlists}
          availableBySeries={availableBySeries}
          onClose={closeWishlists}
          onSelect={setWishSelected}
          onExport={setExporting}
        />
      )}
      {/* "Why this number" for a wishlist number — above the wishlists page, on every screen size. */}
      <DetailSheet
        always
        result={wishSelected}
        onClose={closeWishDetail}
        available={wishSelected !== null && !!availableBySeries[wishSelected.series]?.numbers?.includes(wishSelected.number)}
        savedNames={wishSelected !== null ? savedNames(wishSelected) : []}
        onSave={(r) => setSaving({ series: r.series, number: r.number })}
      />
      {saving && <SaveSheet plate={saving} wishlists={wishlists} onClose={closeSave} />}
      {exporting && (
        <ExportSheet list={exporting} onClose={() => setExporting(null)} onImage={exportImage} onPdf={exportPdf} />
      )}
      {printJob && <PrintWishlist job={printJob} onDone={endPrint} />}
      <SavedToast
        toast={toast}
        priority={toast ? priorityIn(wishlists.lists.find((l) => l.id === toastListId), toast.plate) : null}
        onPriority={(p) => toastListId && wishlists.setPriority(toastListId, toast.plate, p)}
        onDismiss={dismissToast}
        onOpen={() => {
          setWishlistStart(toast.listId ?? wishlists.defaultList()?.id ?? null)
          setShowWishlists(true)
          setToast(null)
        }}
        onChange={() => {
          setSaving(toast.plate)
          setToast(null)
        }}
      />
      <ScrollTopButton />
      {route === 'home' ? (
        <footer className="border-t border-border px-5 py-4 lg:hidden">
          <FooterLinks navigate={goTo} />
        </footer>
      ) : (
        <AboutPage
          navigate={goTo}
          header={
            <header className="sticky top-0 z-30 border-b border-border bg-background">
              <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 lg:px-8">
                <a {...linkProps(goTo, 'home')} aria-label={t('about').back}>
                  <Wordmark />
                </a>
                <HeaderActions
                  layout="wide"
                  navigate={goTo}
                  wishlistCount={wishlists.lists.length}
                  onWishlists={openWishlists}
                />
              </div>
            </header>
          }
        />
      )}
    </>
  )
}
