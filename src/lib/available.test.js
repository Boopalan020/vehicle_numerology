import { describe, expect, it } from 'vitest'
import { STALE_AFTER_MS, isStale, mergeAvailable, parseAvailable } from './available.js'

describe('parseAvailable', () => {
  it('reads the Parivahan copy: one number per line', () => {
    const text = '7721\n7730\n7739\n8528\n'
    expect(parseAvailable(text)).toEqual({ numbers: [7721, 7730, 7739, 8528], skipped: 0 })
  })

  it('handles Windows line endings, spaces and repeats', () => {
    expect(parseAvailable(' 8501 \r\n8502\r\n8501\r\n\r\n').numbers).toEqual([8501, 8502])
  })

  it('accepts short numbers on their own line', () => {
    expect(parseAvailable('1\n09\n123').numbers).toEqual([1, 9, 123])
  })

  it('reads a grid row copied as several 4-digit numbers', () => {
    expect(parseAvailable('7721\t7730  7739').numbers).toEqual([7721, 7730, 7739])
    expect(parseAvailable('• 7721 • • 7730 •').numbers).toEqual([7721, 7730])
  })

  it('skips page text instead of reading numbers out of it', () => {
    const text = [
      'All Available (Fancy / Choice) Numbers',
      '(9 of 23)',
      '4 5 6 7 8 9 10 11 12 13',
      'Rs. 5,000',
      'TN52AH',
      '7721',
    ].join('\n')
    expect(parseAvailable(text)).toEqual({ numbers: [7721], skipped: 5 })
  })

  it('ignores 0000 and numbers longer than 4 digits', () => {
    expect(parseAvailable('0000\n12345\n0001')).toEqual({ numbers: [1], skipped: 2 })
  })

  it('returns nothing for empty input', () => {
    expect(parseAvailable('')).toEqual({ numbers: [], skipped: 0 })
    expect(parseAvailable(undefined)).toEqual({ numbers: [], skipped: 0 })
  })
})

describe('mergeAvailable', () => {
  it('adds pages together and counts only new numbers', () => {
    const page1 = mergeAvailable([], [1, 5, 9])
    expect(page1).toEqual({ numbers: [1, 5, 9], added: 3 })
    expect(mergeAvailable(page1.numbers, [9, 12, 3])).toEqual({ numbers: [1, 3, 5, 9, 12], added: 2 })
  })

  it('reports 0 added when a page is pasted twice', () => {
    expect(mergeAvailable([7721, 7730], [7730, 7721]).added).toBe(0)
  })
})

describe('isStale', () => {
  it('flags a list older than a day', () => {
    const now = 1_000_000_000_000
    expect(isStale(now - STALE_AFTER_MS - 1, now)).toBe(true)
    expect(isStale(now - 1000, now)).toBe(false)
    expect(isStale(undefined, now)).toBe(false)
  })
})
