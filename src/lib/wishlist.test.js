import { describe, expect, it } from 'vitest'
import {
  EMPTY_WISHLISTS,
  addToList,
  cleanName,
  createList,
  defaultList,
  deleteList,
  listResults,
  listsWith,
  recentFirst,
  removeFromList,
  renameList,
  summarizeList,
  setPriority,
  priorityIn,
  hasPriorities,
  groupByPriority,
} from './wishlist.js'
import { chunk, fileName, oldestPaste, workingLong, workingShort } from './exportWishlist.js'
import { calculateOne } from './numerology.js'

const A = { series: 'TN52AH', number: 8502 }
const B = { series: 'TN09AB', number: 1234 }

function twoLists() {
  let s = createList(EMPTY_WISHLISTS, "Dad's Innova", A, 1, 'a')
  s = createList(s, 'My new bike', null, 2, 'b')
  return s
}

describe('wishlists', () => {
  it('creates a named list with its first plate and makes it the default', () => {
    const s = createList(EMPTY_WISHLISTS, "  Dad's   Innova ", A, 100, 'a')
    expect(s.lists).toEqual([{ id: 'a', name: "Dad's Innova", createdAt: 100, updatedAt: 100, items: [{ ...A, addedAt: 100 }] }])
    expect(defaultList(s).id).toBe('a')
  })

  it('adds a plate once, and remembers the list used last', () => {
    let s = twoLists()
    s = addToList(s, 'a', B, 5)
    s = addToList(s, 'a', B, 6)
    expect(s.lists[0].items).toHaveLength(2)
    expect(s.lastUsedId).toBe('a')
    s = addToList(s, 'b', A)
    expect(defaultList(s).id).toBe('b')
  })

  it('finds every list holding a plate, matching series as well as number', () => {
    let s = addToList(twoLists(), 'b', A)
    expect(listsWith(s, A)).toEqual(['a', 'b'])
    expect(listsWith(s, { series: 'TN09AB', number: 8502 })).toEqual([])
    s = removeFromList(s, 'a', A)
    expect(listsWith(s, A)).toEqual(['b'])
  })

  it('renames, ignoring a blank name', () => {
    let s = renameList(twoLists(), 'b', 'Scooty')
    expect(s.lists[1].name).toBe('Scooty')
    expect(renameList(s, 'b', '   ').lists[1].name).toBe('Scooty')
  })

  it('deletes a list and moves the default to another list', () => {
    const s = deleteList(twoLists(), 'b')
    expect(s.lists.map((l) => l.id)).toEqual(['a'])
    expect(s.lastUsedId).toBe('a')
    expect(deleteList(s, 'a')).toEqual({ lists: [], lastUsedId: null })
  })

  it('puts the most recently changed list first', () => {
    let s = twoLists() // a at 1, b at 2
    expect(recentFirst(s.lists).map((l) => l.id)).toEqual(['b', 'a'])
    s = addToList(s, 'a', B, 10)
    expect(recentFirst(s.lists).map((l) => l.id)).toEqual(['a', 'b'])
    s = removeFromList(s, 'b', A, 20)
    expect(recentFirst(s.lists).map((l) => l.id)).toEqual(['b', 'a'])
    s = renameList(s, 'a', 'Innova', 30)
    expect(recentFirst(s.lists).map((l) => l.id)).toEqual(['a', 'b'])
  })

  it('caps names at 40 characters', () => {
    expect(cleanName('x'.repeat(60))).toHaveLength(40)
  })

  it('shows a list luckiest first and counts lucky and available numbers', () => {
    let s = addToList(twoLists(), 'a', B)
    const results = listResults(s.lists[0])
    expect(results.map((r) => r.number)).toEqual([8502, 1234]) // Very lucky before Weak
    expect(summarizeList(results, { TN52AH: { numbers: [8502], updatedAt: 1 } })).toEqual({ count: 2, lucky: 1, available: 1, high: 0 })
  })
})

describe('export helpers', () => {
  it('writes the working on one line', () => {
    expect(workingLong(calculateOne('TN52AH', 8502))).toBe('22 + 8+5+0+2 (15) = 37')
    expect(workingLong(calculateOne('TN09AB', 9999))).toBe('21 + 9+9+9+9 (36) = 57 → 12')
    expect(workingShort(calculateOne('TN09AB', 9999))).toBe('21 + 36 = 57 → 12')
  })

  it('splits long lists into image-sized parts', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
    expect(chunk([], 8)).toEqual([])
  })

  it('makes safe file names', () => {
    expect(fileName("Dad's Innova", 1, 2, 'png')).toBe('enn-dad-s-innova-1-of-2.png')
    expect(fileName('அப்பா கார்', 1, 1, 'png')).toBe('enn-wishlist.png')
  })

  it('dates the availability note by the oldest paste used', () => {
    const results = [calculateOne('TN52AH', 8502), calculateOne('TN09AB', 1234)]
    const avail = { TN52AH: { numbers: [8502], updatedAt: 50 }, TN09AB: { numbers: [1234], updatedAt: 20 } }
    expect(oldestPaste(results, avail)).toBe(20)
    expect(oldestPaste(results, {})).toBe(null)
  })
})

describe('priorities', () => {
  const C = { series: 'TN52AH', number: 7777 }
  function threeIn() {
    let s = createList(EMPTY_WISHLISTS, 'Car', A, 1, 'a')
    s = addToList(s, 'a', B, 2)
    s = addToList(s, 'a', { ...C, priority: 2 }, 3)
    return s
  }

  it('starts a new entry with the priority it was saved with, ignoring junk', () => {
    const s = threeIn()
    expect(priorityIn(s.lists[0], C)).toBe(2)
    expect(priorityIn(s.lists[0], A)).toBe(null)
    const bad = createList(EMPTY_WISHLISTS, 'X', { ...A, priority: 9 }, 1, 'x')
    expect(bad.lists[0].items[0]).not.toHaveProperty('priority')
  })

  it('sets and clears a priority in one list only, and marks the list changed', () => {
    let s = threeIn()
    s = createList(s, 'Bike', A, 4, 'b')
    s = setPriority(s, 'a', A, 1, 10)
    expect(priorityIn(s.lists[0], A)).toBe(1)
    expect(priorityIn(s.lists[1], A)).toBe(null)
    expect(s.lists[0].updatedAt).toBe(10)
    s = setPriority(s, 'a', A, null, 11)
    expect(s.lists[0].items[0]).not.toHaveProperty('priority')
    expect(hasPriorities(s.lists[0])).toBe(true) // C is still Medium
  })

  it('leaves a list alone when the number is not in it', () => {
    const s = threeIn()
    expect(setPriority(s, 'a', { series: 'KA01AA', number: 1 }, 1, 99).lists[0].updatedAt).toBe(3)
  })

  it('orders by priority then luck, or by luck alone', () => {
    let s = setPriority(threeIn(), 'a', B, 1, 5)
    const byPriority = listResults(s.lists[0])
    expect(byPriority.map((r) => r.priority)).toEqual([1, 2, null])
    expect(byPriority[0].number).toBe(1234)
    const best = listResults(s.lists[0], 'best')
    const plain = listResults(createList(EMPTY_WISHLISTS, 'P', A, 1, 'p').lists[0])
    expect(best).toHaveLength(3)
    expect(plain[0].priority).toBe(null)
    expect(groupByPriority(byPriority).map((g) => [g.priority, g.results.length])).toEqual([
      [1, 1],
      [2, 1],
      [null, 1],
    ])
    expect(summarizeList(byPriority).high).toBe(1)
  })
})
