// "Available" numbers, pasted from the Parivahan fancy-number portal
// (fancy.parivahan.gov.in → All Available (Fancy / Choice) Numbers).
//
// Copying the green and orange boxes from that page gives one bare number per
// line ("7721"), with no series — so a paste is always attached to the plate
// series the viewer has open in Enn. The portal shows ~100 numbers a page over
// many pages, so pastes add to the saved list rather than replace it.
//
// Saved per series on this device only: { [series]: { numbers, updatedAt } }.

import { NUMBER_MAX, NUMBER_MIN } from './numerology.js'

export const STALE_AFTER_MS = 24 * 60 * 60 * 1000

const ONE_NUMBER = /^\d{1,4}$/
const FOUR_DIGITS = /^\d{4}$/

/**
 * Pull plate numbers out of pasted text.
 *
 * A line counts if it is a single 1–4 digit number, or a row of numbers that
 * are all exactly 4 digits (a grid row copied as "7721 7730 7739"). Anything
 * else — "9 of 23", "Home", "Rs. 5,000" — is skipped whole, so stray page
 * text can't turn into plate numbers.
 *
 * @returns {{ numbers: number[], skipped: number }} numbers sorted, no repeats;
 *   skipped = non-blank lines that weren't read.
 */
export function parseAvailable(text) {
  const found = new Set()
  let skipped = 0
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    // Non-breaking spaces and the portal's "•" dots come along with a copy.
    const line = raw.replace(/[ •·]/g, ' ').trim()
    if (!line) continue
    const tokens = line.split(/[\s,;]+/).filter(Boolean)
    const ok =
      (tokens.length === 1 && ONE_NUMBER.test(tokens[0])) ||
      (tokens.length > 1 && tokens.every((tok) => FOUR_DIGITS.test(tok)))
    if (!ok) {
      skipped++
      continue
    }
    let added = false
    for (const tok of tokens) {
      const n = Number(tok)
      if (n >= NUMBER_MIN && n <= NUMBER_MAX) {
        found.add(n)
        added = true
      }
    }
    if (!added) skipped++ // "0000"
  }
  return { numbers: [...found].sort((a, b) => a - b), skipped }
}

/**
 * Add newly pasted numbers to a saved list.
 * @returns {{ numbers: number[], added: number }}
 */
export function mergeAvailable(existing = [], incoming = []) {
  const merged = new Set(existing)
  const before = merged.size
  for (const n of incoming) merged.add(n)
  return { numbers: [...merged].sort((a, b) => a - b), added: merged.size - before }
}

export function isStale(updatedAt, now = Date.now()) {
  return typeof updatedAt === 'number' && now - updatedAt > STALE_AFTER_MS
}
