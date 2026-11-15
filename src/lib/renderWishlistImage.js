// Draws a wishlist as WhatsApp-friendly PNG images, straight onto a canvas —
// no screenshot library. The browser shapes the text itself, so Tamil comes
// out right. Always light, whatever theme the app is in. Up to
// IMAGE_PAGE_SIZE numbers per image; longer lists become "1 of 2", "2 of 2".

import { formatNumber, spacedSeries } from './numerology.js'
import { PATTERN_BY_KEY } from './fancy.js'
import { translate } from './i18n.js'
import { LIGHT, VERDICT_ICON_PATHS } from './verdictIcons.js'
import { IMAGE_PAGE_SIZE, SITE_ADDRESS, chunk, fileName, formatDate, oldestPaste, priorityDots, workingLong } from './exportWishlist.js'

const W = 1080
const PAD = 64
const SANS = 'Catamaran, "Noto Sans Tamil", system-ui, sans-serif'
const PLATE = '"Saira Condensed", "Arial Narrow", sans-serif'

function font(weight, size, family = SANS) {
  return `${weight} ${size}px ${family}`
}

// Shrinks the font until the text fits, down to `min` px.
function fitFont(ctx, text, weight, size, maxWidth, family = SANS, min = 18) {
  let s = size
  ctx.font = font(weight, s, family)
  while (s > min && ctx.measureText(text).width > maxWidth) {
    s -= 2
    ctx.font = font(weight, s, family)
  }
  return s
}

function wrap(ctx, text, maxWidth) {
  const words = text.split(' ')
  const lines = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (line && ctx.measureText(test).width > maxWidth) {
      lines.push(line)
      line = w
    } else line = test
  }
  if (line) lines.push(line)
  return lines
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function drawIcon(ctx, path, x, y, size, color, lineWidth = 2.2) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 16, size / 16)
  ctx.strokeStyle = color
  ctx.lineWidth = lineWidth
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke(new Path2D(path))
  ctx.restore()
}

// White plate with the blue IND strip, like the app's FullPlate. Returns its width.
function drawPlate(ctx, x, y, text) {
  const h = 84
  const strip = 34
  ctx.font = font(700, 58, PLATE)
  if ('letterSpacing' in ctx) ctx.letterSpacing = '2px'
  const tw = ctx.measureText(text).width
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'
  const w = strip + 22 + tw + 22
  roundRect(ctx, x, y, w, h, 10)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.save()
  ctx.clip()
  ctx.fillStyle = LIGHT.plateStrip
  ctx.fillRect(x, y, strip, h)
  ctx.restore()
  roundRect(ctx, x, y, w, h, 10)
  ctx.lineWidth = 4
  ctx.strokeStyle = LIGHT.foreground
  ctx.stroke()
  ctx.fillStyle = '#ffffff'
  ctx.font = font(800, 13)
  ctx.textAlign = 'center'
  ctx.fillText('IND', x + strip / 2, y + h - 12)
  ctx.textAlign = 'left'
  ctx.fillStyle = LIGHT.foreground
  ctx.font = font(700, 58, PLATE)
  if ('letterSpacing' in ctx) ctx.letterSpacing = '2px'
  ctx.fillText(text, x + strip + 22, y + 63)
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'
  return w
}

const tr = (lang, key, ...args) => translate(lang, key, ...args)

function itemHeight(showWorking) {
  return showWorking ? 236 : 196
}
const GROUP_HEADING_H = 76
const RANK_W = 64

// Where High / Medium / Low headings go on one image: before each group's
// first number, and again at the top when a group carries on from the last image.
function headingsOn(results, grouped) {
  if (!grouped) return new Set()
  const at = new Set()
  results.forEach((r, i) => {
    if (i === 0 || results[i - 1].priority !== r.priority) at.add(i)
  })
  return at
}

function drawHeading(ctx, y, priority, lang) {
  ctx.fillStyle = LIGHT.foreground
  ctx.font = font(800, 32)
  const text = `${priorityDots(priority)}  ${tr(lang, 'priorityGroups')[priority ?? 'none']}`
  ctx.fillText(text, PAD, y + 52)
}

function drawItem(ctx, y, r, { lang, showWorking, available, rank }) {
  const top = y + 30
  const left = rank ? PAD + RANK_W : PAD
  if (rank) {
    ctx.fillStyle = LIGHT.foreground
    ctx.font = font(800, 44)
    ctx.fillText(String(rank), PAD, top + 60)
  }
  const plateW = drawPlate(ctx, left, top, `${spacedSeries(r.series)} ${formatNumber(r.number)}`)

  // Right of the plate: the verdict, then availability and fancy pattern.
  const x = left + plateW + 34
  const maxW = W - PAD - x
  const color = LIGHT.bands[r.band.key]
  const word = tr(lang, 'verdicts')[r.band.key]
  drawIcon(ctx, VERDICT_ICON_PATHS[r.band.key], x, top + 6, 34, color, 2.4)
  ctx.fillStyle = color
  fitFont(ctx, word, 800, 40, maxW - 46)
  ctx.fillText(word, x + 46, top + 38)

  const tags = []
  if (r.priority) tags.push({ text: `${priorityDots(r.priority)} ${tr(lang, 'priorityLevels')[r.priority]}`, color: LIGHT.foreground })
  if (available) tags.push({ text: `✓ ${tr(lang, 'available')}*`, color: LIGHT.foreground })
  if (r.fancy.length) {
    const p = PATTERN_BY_KEY[r.fancy[0].key]
    tags.push({ text: `✦ ${lang === 'ta' ? p.labelTa : p.label}`, color: LIGHT.fancy })
  }
  if (tags.length) {
    const line = tags.map((t) => t.text).join('   ')
    const size = fitFont(ctx, line, 700, 30, maxW)
    let tx = x
    for (const t of tags) {
      ctx.font = font(700, size)
      ctx.fillStyle = t.color
      ctx.fillText(t.text, tx, top + 80)
      tx += ctx.measureText(`${t.text}   `).width
    }
  }

  // Under the plate: the working, then the chart's band name.
  let ly = top + 84 + 50
  const band = lang === 'ta' ? r.band.labelTa : r.band.label
  if (showWorking) {
    ctx.fillStyle = LIGHT.foreground
    fitFont(ctx, workingLong(r), 600, 32, W - PAD - left)
    ctx.fillText(workingLong(r), left, ly)
    ly += 40
  }
  ctx.fillStyle = LIGHT.muted
  fitFont(ctx, band, 600, 28, W - PAD - left)
  ctx.fillText(band, left, ly)
}

function drawPage(results, opts) {
  const { lang, listName, total, part, parts, showWorking, availableBySeries, now, ranked, grouped, firstRank } = opts
  const headings = headingsOn(results, grouped)
  const isAvailable = (r) => !!availableBySeries[r.series]?.numbers?.includes(r.number)
  const pasted = oldestPaste(results, availableBySeries)

  // Measure the footer first so the canvas is exactly as tall as it needs.
  const probe = document.createElement('canvas').getContext('2d')
  probe.font = font(500, 26)
  const note = pasted !== null ? wrap(probe, tr(lang, 'exportAvailNote', formatDate(pasted, lang)), W - 2 * PAD) : []
  const footerH = 46 + note.length * 36 + 52 + PAD
  const headerH = 200
  const H = headerH + results.length * itemHeight(showWorking) + headings.size * GROUP_HEADING_H + footerH

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  ctx.textBaseline = 'alphabetic'

  ctx.fillStyle = LIGHT.surface
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#f2b705' // turmeric, the app's one accent
  ctx.fillRect(0, 0, W, 12)

  // Header: list name, count and date, Enn wordmark on the right.
  ctx.font = font(700, 30)
  const brandW = ctx.measureText(' எண்').width
  ctx.font = font(800, 40)
  const ennW = ctx.measureText('Enn').width
  ctx.fillStyle = LIGHT.foreground
  ctx.fillText('Enn', W - PAD - brandW - ennW, 92)
  ctx.font = font(700, 30)
  ctx.fillStyle = LIGHT.muted
  ctx.fillText(' எண்', W - PAD - brandW, 92)

  ctx.fillStyle = LIGHT.foreground
  fitFont(ctx, listName, 800, 58, W - 2 * PAD - brandW - ennW - 40, SANS, 30)
  ctx.fillText(listName, PAD, 100)
  const sub = [tr(lang, 'exportNumbers', total), formatDate(now, lang), parts > 1 ? tr(lang, 'exportPart', part, parts) : null]
    .filter(Boolean)
    .join(' · ')
  ctx.font = font(600, 30)
  ctx.fillStyle = LIGHT.muted
  ctx.fillText(sub, PAD, 150)

  let y = headerH - 16
  results.forEach((r, i) => {
    if (headings.has(i)) {
      if (i > 0) {
        ctx.fillStyle = LIGHT.border
        ctx.fillRect(PAD, y, W - 2 * PAD, 2)
      }
      drawHeading(ctx, y, r.priority, lang)
      y += GROUP_HEADING_H
    } else {
      ctx.fillStyle = LIGHT.border
      ctx.fillRect(PAD, y, W - 2 * PAD, 2)
    }
    drawItem(ctx, y, r, { lang, showWorking, available: isAvailable(r), rank: ranked ? firstRank + i : null })
    y += itemHeight(showWorking)
  })
  ctx.fillStyle = LIGHT.borderStrong
  ctx.fillRect(PAD, y, W - 2 * PAD, 2)

  y += 46
  ctx.font = font(500, 26)
  ctx.fillStyle = LIGHT.muted
  for (const line of note) {
    ctx.fillText(line, PAD, y)
    y += 36
  }
  ctx.fillText(tr(lang, 'exportDisclaimer'), PAD, y)
  y += 52
  ctx.font = font(800, 32)
  ctx.fillStyle = LIGHT.foreground
  ctx.fillText(SITE_ADDRESS, PAD, y)
  return canvas
}

// Web fonts load lazily; make sure the faces (and Tamil glyph subsets) the
// image uses are ready, or the canvas silently falls back to system fonts.
async function loadFonts(sample) {
  if (!document.fonts?.load) return
  await Promise.all([
    document.fonts.load(font(700, 58, PLATE), 'TN 0123456789'),
    ...[500, 600, 700, 800].map((w) => document.fonts.load(font(w, 30), sample)),
  ]).catch(() => {})
}

/**
 * @returns {Promise<File[]>} one PNG per part.
 */
export async function renderWishlistImages({
  listName,
  results,
  lang,
  showWorking,
  availableBySeries = {},
  now = Date.now(),
  ranked = false,
  grouped = false,
}) {
  const sample = [
    listName,
    ...Object.values(translate(lang, 'verdicts')),
    ...Object.values(translate(lang, 'priorityGroups')),
    translate(lang, 'available'),
    'எண்',
    '✓✦→●○',
  ]
    .join(' ')
  await loadFonts(sample)
  const pages = chunk(results, IMAGE_PAGE_SIZE)
  const files = []
  for (let i = 0; i < pages.length; i++) {
    const canvas = drawPage(pages[i], {
      lang,
      listName,
      total: results.length,
      part: i + 1,
      parts: pages.length,
      showWorking,
      availableBySeries,
      now,
      ranked,
      grouped,
      firstRank: i * IMAGE_PAGE_SIZE + 1,
    })
    const blob = await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
    )
    files.push(new File([blob], fileName(listName, i + 1, pages.length, 'png'), { type: 'image/png' }))
  }
  return files
}

/** Phones: hand all images to the share menu (WhatsApp etc.). Elsewhere: download them. */
export async function shareOrDownload(files, title) {
  const touch = window.matchMedia?.('(pointer: coarse)').matches
  if (touch && navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files, title })
      return 'shared'
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelled'
      // fall through to download
    }
  }
  for (const f of files) {
    const url = URL.createObjectURL(f)
    const a = document.createElement('a')
    a.href = url
    a.download = f.name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }
  return 'downloaded'
}
