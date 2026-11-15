// Named wishlists: "Dad's Innova", "My new bike". Each holds plate numbers
// from any series. Only the plate (series + number) and when it was added
// are stored — verdict, fancy pattern and availability are worked out again
// whenever a list is shown, so they always match the current rules and the
// latest Parivahan paste.
//
// State shape (saved on this device under "enn:wishlists"):
//   { lists: [{ id, name, createdAt, updatedAt, items: [{ series, number, addedAt, priority? }] }], lastUsedId }
// priority is how much you want that number in that list: 1 High, 2 Medium,
// 3 Low, or missing for none. The same number can rank differently in two lists.
// Every function here is pure and returns a new state.

import { calculateOne, compareBestFirst } from './numerology.js'

export const EMPTY_WISHLISTS = { lists: [], lastUsedId: null }
export const NAME_MAX = 40
export const PRIORITIES = [1, 2, 3] // High, Medium, Low

const validPriority = (p) => (PRIORITIES.includes(p) ? p : undefined)

function newItem({ series, number, priority }, now) {
  const p = validPriority(priority)
  return p ? { series, number, addedAt: now, priority: p } : { series, number, addedAt: now }
}

function newId() {
  return globalThis.crypto?.randomUUID?.() ?? `w${Date.now()}${Math.random().toString(36).slice(2, 8)}`
}

export function cleanName(name) {
  return String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX)
}

const samePlate = (item, series, number) => item.series === series && item.number === number

function mapList(state, listId, fn) {
  return { ...state, lists: state.lists.map((l) => (l.id === listId ? fn(l) : l)) }
}

/** New list, optionally with a first plate in it. Becomes the last-used list. */
export function createList(state, name, plate = null, now = Date.now(), id = newId()) {
  const items = plate ? [newItem(plate, now)] : []
  return {
    lists: [...state.lists, { id, name: cleanName(name), createdAt: now, updatedAt: now, items }],
    lastUsedId: id,
  }
}

/** `plate` may carry a priority, which the new entry starts with. */
export function addToList(state, listId, plate, now = Date.now()) {
  const { series, number } = plate
  const next = mapList(state, listId, (l) =>
    l.items.some((it) => samePlate(it, series, number))
      ? l
      : { ...l, updatedAt: now, items: [...l.items, newItem(plate, now)] },
  )
  return { ...next, lastUsedId: listId }
}

export function removeFromList(state, listId, { series, number }, now = Date.now()) {
  return mapList(state, listId, (l) => ({
    ...l,
    updatedAt: now,
    items: l.items.filter((it) => !samePlate(it, series, number)),
  }))
}

/** Set (1–3) or clear (null) a saved number's priority in one list. */
export function setPriority(state, listId, { series, number }, priority, now = Date.now()) {
  const p = validPriority(priority)
  return mapList(state, listId, (l) => {
    if (!l.items.some((it) => samePlate(it, series, number))) return l
    const items = l.items.map((it) => {
      if (!samePlate(it, series, number)) return it
      const { priority: _old, ...rest } = it
      return p ? { ...rest, priority: p } : rest
    })
    return { ...l, updatedAt: now, items }
  })
}

/** This number's priority in a list, or null. */
export function priorityIn(list, { series, number }) {
  return list?.items.find((it) => samePlate(it, series, number))?.priority ?? null
}

export function hasPriorities(list) {
  return list.items.some((it) => validPriority(it.priority))
}

export function renameList(state, listId, name, now = Date.now()) {
  const clean = cleanName(name)
  return clean ? mapList(state, listId, (l) => ({ ...l, name: clean, updatedAt: now })) : state
}

/** For the wishlists page: the list changed most recently first. */
export function recentFirst(lists) {
  const changed = (l) => l.updatedAt ?? l.createdAt ?? 0
  return [...lists].sort((a, b) => changed(b) - changed(a))
}

export function deleteList(state, listId) {
  const lists = state.lists.filter((l) => l.id !== listId)
  return { lists, lastUsedId: state.lastUsedId === listId ? (lists.at(-1)?.id ?? null) : state.lastUsedId }
}

/** The list a one-tap save goes to: the last one used, else the newest. */
export function defaultList(state) {
  return state.lists.find((l) => l.id === state.lastUsedId) ?? state.lists.at(-1) ?? null
}

/** Ids of every list holding this plate. */
export function listsWith(state, { series, number }) {
  return state.lists.filter((l) => l.items.some((it) => samePlate(it, series, number))).map((l) => l.id)
}

const priorityRank = (r) => r.priority ?? PRIORITIES.length + 1

/**
 * A list's plates as full results, each carrying its `priority` (or null).
 * 'priority': High, Medium, Low, then none — luckiest first inside each.
 * 'best': luckiest first, priority ignored.
 */
export function listResults(list, order = 'priority') {
  const results = list.items.map((it) => ({ ...calculateOne(it.series, it.number), priority: validPriority(it.priority) ?? null }))
  return results.sort(order === 'best' ? compareBestFirst : (a, b) => priorityRank(a) - priorityRank(b) || compareBestFirst(a, b))
}

/** Priority-ordered results in runs: [{ priority: 1, results }, …, { priority: null, results }]. */
export function groupByPriority(results) {
  const groups = []
  for (const r of results) {
    const last = groups.at(-1)
    if (last && last.priority === r.priority) last.results.push(r)
    else groups.push({ priority: r.priority, results: [r] })
  }
  return groups
}

/**
 * Counts for a list's summary line. `availableBySeries` is the saved
 * Parivahan pastes ({ [series]: { numbers, updatedAt } }).
 */
export function summarizeList(results, availableBySeries = {}) {
  let lucky = 0
  let available = 0
  let high = 0
  for (const r of results) {
    if (r.band.key === 'miga' || r.band.key === 'adhishtam') lucky++
    if (availableBySeries[r.series]?.numbers?.includes(r.number)) available++
    if (r.priority === 1) high++
  }
  return { count: results.length, lucky, available, high }
}
