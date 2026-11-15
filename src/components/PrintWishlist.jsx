import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { formatNumber, spacedSeries } from '../lib/numerology.js'
import { PATTERN_BY_KEY } from '../lib/fancy.js'
import { SITE_ADDRESS, formatDate, oldestPaste, priorityDots, workingShort } from '../lib/exportWishlist.js'
import { groupByPriority } from '../lib/wishlist.js'
import { LIGHT } from '../lib/verdictIcons.js'
import { useLang } from '../lib/LangContext.jsx'

// The PDF export: an A4 summary table, printed through the browser's own
// print dialog ("Save as PDF"). Printing keeps Tamil text shaped correctly
// and selectable without bundling a PDF library and Tamil fonts. Rendered
// outside #root; index.css hides everything else while printing. Colours are
// fixed light values so a dark-theme screen still prints on white.
//
// The title and column headings sit in <thead>, which browsers repeat at the
// top of every printed page.
export function PrintWishlist({ job, onDone }) {
  const { t, lang, verdict, bandLabel, fancyLabel } = useLang()
  const { list, results, showWorking, availableBySeries, now, ranked = false, grouped = false, showPriority = ranked } = job

  useEffect(() => {
    const previousTitle = document.title
    // Becomes the suggested PDF file name.
    document.title = `${list.name} - Enn`
    function after() {
      document.title = previousTitle
      onDone()
    }
    window.addEventListener('afterprint', after, { once: true })
    // Let the portal paint before the print dialog snapshots the page.
    const id = setTimeout(() => window.print(), 50)
    return () => {
      clearTimeout(id)
      window.removeEventListener('afterprint', after)
      document.title = previousTitle
    }
  }, [list, onDone])

  const isAvailable = (r) => !!availableBySeries[r.series]?.numbers?.includes(r.number)
  const pasted = oldestPaste(results, availableBySeries)
  const cell = { padding: '7px 10px 7px 0', borderBottom: `1px solid ${LIGHT.border}`, verticalAlign: 'top', textAlign: 'left' }
  const head = { ...cell, borderBottom: `2px solid ${LIGHT.foreground}`, fontSize: '11pt', color: LIGHT.muted, fontWeight: 700 }
  const columns = 3 + (showWorking ? 1 : 0) + (ranked ? 1 : 0) + (showPriority ? 1 : 0)
  const levels = t('priorityLevels')
  const groups = grouped ? groupByPriority(results) : [{ priority: null, results }]
  const rankOf = new Map(results.map((r, i) => [r, i + 1]))

  return createPortal(
    <div className="print-only" style={{ color: LIGHT.foreground, background: '#fff', fontFamily: 'var(--font-sans)', fontSize: '12pt', lineHeight: 1.35 }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th colSpan={columns} style={{ textAlign: 'left', paddingBottom: '10px', fontWeight: 400 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '16px' }}>
                <span style={{ fontSize: '22pt', fontWeight: 800 }}>{list.name}</span>
                <span style={{ fontSize: '15pt', fontWeight: 800, whiteSpace: 'nowrap' }}>
                  Enn <span style={{ color: LIGHT.muted, fontWeight: 700 }}>எண்</span>
                </span>
              </div>
              <div style={{ color: LIGHT.muted, fontSize: '11pt' }}>
                {t('exportNumbers', results.length)} · {t('exportedOn', formatDate(now, lang))}
              </div>
            </th>
          </tr>
          <tr>
            {ranked && <th style={{ ...head, width: '28px' }}>{t('exportColRank')}</th>}
            {showPriority && <th style={head}>{t('exportColPriority')}</th>}
            <th style={head}>{t('exportColNumber')}</th>
            <th style={head}>{t('exportColVerdict')}</th>
            {showWorking && <th style={head}>{t('exportColWorking')}</th>}
            <th style={head}>{t('exportColNotes')}</th>
          </tr>
        </thead>
        {groups.map((g) => (
        <tbody key={g.priority ?? 'none'}>
          {grouped && (
            <tr style={{ breakAfter: 'avoid' }}>
              <td colSpan={columns} style={{ padding: '14px 0 6px', borderBottom: `1.5px solid ${LIGHT.foreground}`, fontWeight: 800, fontSize: '13pt' }}>
                <span style={{ letterSpacing: '1px' }}>{priorityDots(g.priority)}</span> {t('priorityGroups')[g.priority ?? 'none']} ({g.results.length})
              </td>
            </tr>
          )}
          {g.results.map((r) => (
            <tr key={`${r.series}:${r.number}`} style={{ breakInside: 'avoid' }}>
              {ranked && <td style={{ ...cell, fontWeight: 800, fontSize: '13pt' }}>{rankOf.get(r)}</td>}
              {showPriority && (
                <td style={{ ...cell, whiteSpace: 'nowrap', fontWeight: 700 }}>
                  {r.priority ? (
                    <>
                      <span style={{ letterSpacing: '1px' }}>{priorityDots(r.priority)}</span> {levels[r.priority]}
                    </>
                  ) : (
                    <span style={{ color: LIGHT.muted }}>–</span>
                  )}
                </td>
              )}
              <td style={{ ...cell, fontFamily: 'var(--font-plate)', fontSize: '15pt', fontWeight: 700, whiteSpace: 'nowrap', letterSpacing: '0.5px' }}>
                {spacedSeries(r.series)} {formatNumber(r.number)}
              </td>
              <td style={cell}>
                <div style={{ color: LIGHT.bands[r.band.key], fontWeight: 800 }}>{verdict(r.band)}</div>
                <div style={{ color: LIGHT.muted, fontSize: '10pt' }}>{bandLabel(r.band)}</div>
              </td>
              {showWorking && <td style={{ ...cell, whiteSpace: 'nowrap' }}>{workingShort(r)}</td>}
              <td style={cell}>
                {isAvailable(r) && <div style={{ fontWeight: 700 }}>✓ {t('available')}*</div>}
                {r.fancy.length > 0 && (
                  <div style={{ color: LIGHT.fancy, fontWeight: 700 }}>✦ {fancyLabel(PATTERN_BY_KEY[r.fancy[0].key])}</div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
        ))}
      </table>
      <div style={{ marginTop: '14px', color: LIGHT.muted, fontSize: '10pt', breakInside: 'avoid' }}>
        {pasted !== null && <p style={{ margin: '0 0 4px' }}>{t('exportAvailNote', formatDate(pasted, lang))}</p>}
        <p style={{ margin: '0 0 4px' }}>{t('exportDisclaimer')}</p>
        <p style={{ margin: 0, color: LIGHT.foreground, fontWeight: 800, fontSize: '12pt' }}>{SITE_ADDRESS}</p>
      </div>
    </div>,
    document.body,
  )
}
