// Shared pieces of the wishlist image and PDF exports: page splitting, the
// one-line working, file names and the site address printed on every export.

import { digitSum, formatNumber, letterBreakdown } from './numerology.js'

export const SITE_ADDRESS = 'vehicle-numerology-eight.vercel.app'
export const IMAGE_PAGE_SIZE = 8

// ●●● High, ●●○ Medium, ●○○ Low — readable on a black-and-white printout.
const DOTS = { 1: '●●●', 2: '●●○', 3: '●○○' }
export function priorityDots(priority) {
  return DOTS[priority] ?? '○○○'
}

/** Split a list into image-sized parts: [[8], [8], [rest]]. */
export function chunk(items, size = IMAGE_PAGE_SIZE) {
  const out = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}

export function seriesTotal(series) {
  return letterBreakdown(series).reduce((s, l) => s + l.value, 0)
}

/** "15 + 8+5+0+2 (15) = 30 → 3" — series total, the digits, the total, then any reduction. */
export function workingLong(result) {
  const digits = [...formatNumber(result.number)].join('+')
  const reduced = result.reductionPath.slice(1)
  return `${seriesTotal(result.series)} + ${digits} (${digitSum(result.number)}) = ${result.total}${reduced.map((v) => ` → ${v}`).join('')}`
}

/** "15 + 15 = 30 → 3" — the short form for the PDF table. */
export function workingShort(result) {
  const reduced = result.reductionPath.slice(1)
  return `${seriesTotal(result.series)} + ${digitSum(result.number)} = ${result.total}${reduced.map((v) => ` → ${v}`).join('')}`
}

/** "dads-innova-1-of-2.png" — ASCII letters and digits only, Tamil names fall back to "wishlist". */
export function fileName(listName, part, parts, ext) {
  const slug =
    String(listName)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'wishlist'
  return `enn-${slug}${parts > 1 ? `-${part}-of-${parts}` : ''}.${ext}`
}

/** Oldest paste date among the series that have an available number in this export. */
export function oldestPaste(results, availableBySeries = {}) {
  let oldest = null
  for (const r of results) {
    const entry = availableBySeries[r.series]
    if (entry?.numbers?.includes(r.number) && (oldest === null || entry.updatedAt < oldest)) oldest = entry.updatedAt
  }
  return oldest
}

export function formatDate(ts, lang) {
  return new Intl.DateTimeFormat(lang === 'ta' ? 'ta-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(ts)
}
