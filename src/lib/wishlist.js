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
//
// A list may also carry `order`: your own order inside a priority group, set
// by dragging in Arrange — { "1": ["TN52AH:8515", "TN52AH:8016"], "none": [...] }.
// A group with no entry stays luckiest first. Numbers missing from a group's
// entry (newly added, or just moved in from another priority) go to its bottom.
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

/** "TN52AH:8515" — how a number is named inside a list's saved order. */
export const plateKey = ({ series, number }) => `${series}:${number}`

/** The key a priority group's order is saved under: "1", "2", "3" or "none". */
export const groupKey = (priority) => (PRIORITIES.includes(priority) ? String(priority) : 'none')

// Drops a number from every saved group order (it left the list, or its group).
function withoutInOrder(order, key) {
  if (!order) return order
  const next = {}
  for (const [g, keys] of Object.entries(order)) next[g] = keys.filter((k) => k !== key)
  return next
}

// A number joining a group you've arranged goes to the end of your order.
function joinGroup(order, priority, key) {
  const g = groupKey(priority)
  if (!order?.[g]?.length) return order
  return { ...order, [g]: [...order[g].filter((k) => k !== key), key] }
}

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
      : {
          ...l,
          updatedAt: now,
          items: [...l.items, newItem(plate, now)],
          ...(l.order ? { order: joinGroup(l.order, validPriority(plate.priority), plateKey(plate)) } : {}),
        },
  )
  return { ...next, lastUsedId: listId }
}

export function removeFromList(state, listId, { series, number }, now = Date.now()) {
  return mapList(state, listId, (l) => ({
    ...l,
    updatedAt: now,
    items: l.items.filter((it) => !samePlate(it, series, number)),
    ...(l.order ? { order: withoutInOrder(l.order, plateKey({ series, number })) } : {}),
  }))
}

/** What's needed to undo removing this number: its entry and its place in your order. */
export function removedEntry(list, plate) {
  const item = list.items.find((it) => samePlate(it, plate.series, plate.number))
  if (!item) return null
  const key = plateKey(plate)
  const places = {}
  for (const [g, keys] of Object.entries(list.order ?? {})) {
    const i = keys.indexOf(key)
    if (i !== -1) places[g] = i
  }
  return { item, places }
}

/** Undo: put a removed number back as it was — same priority, same place. */
export function restoreToList(state, listId, entry, now = Date.now()) {
  if (!entry) return state
  const { item, places } = entry
  return mapList(state, listId, (l) => {
    if (l.items.some((it) => samePlate(it, item.series, item.number))) return l
    let order = l.order
    if (order) {
      order = { ...order }
      for (const [g, i] of Object.entries(places)) {
        if (!order[g]) continue
        const keys = [...order[g]]
        keys.splice(Math.min(i, keys.length), 0, plateKey(item))
        order[g] = keys
      }
    }
    return { ...l, updatedAt: now, items: [...l.items, item], ...(order ? { order } : {}) }
  })
}

/** Set (1–3) or clear (null) a saved number's priority in one list. */
export function setPriority(state, listId, { series, number }, priority, now = Date.now()) {
  const p = validPriority(priority)
  return mapList(state, listId, (l) => {
    const current = l.items.find((it) => samePlate(it, series, number))
    if (!current || (validPriority(current.priority) ?? null) === (p ?? null)) return l
    const items = l.items.map((it) => {
      if (!samePlate(it, series, number)) return it
      const { priority: _old, ...rest } = it
      return p ? { ...rest, priority: p } : rest
    })
    // It joins the bottom of its new group, wherever it sat before.
    const key = plateKey({ series, number })
    const order = l.order && joinGroup(withoutInOrder(l.order, key), p, key)
    return { ...l, updatedAt: now, items, ...(order ? { order } : {}) }
  })
}

/** Save your own order for one priority group (keys from plateKey). */
export function setGroupOrder(state, listId, group, keys, now = Date.now()) {
  return mapList(state, listId, (l) => ({ ...l, updatedAt: now, order: { ...l.order, [group]: [...keys] } }))
}

/** Back to luckiest first for one group. */
export function resetGroupOrder(state, listId, group, now = Date.now()) {
  return mapList(state, listId, (l) => {
    if (!l.order?.[group]) return l
    const { [group]: _gone, ...order } = l.order
    return { ...l, updatedAt: now, order }
  })
}

export function hasCustomOrder(list, group) {
  const order = list.order ?? {}
  return group === undefined ? Object.values(order).some((keys) => keys.length > 0) : (order[group]?.length ?? 0) > 0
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
 * 'priority': High, Medium, Low, then none. Inside each, your own order if
 *   you've arranged that group (anything not in it after, oldest first),
 *   otherwise luckiest first.
 * 'best': luckiest first, priority and your order ignored.
 */
export function listResults(list, order = 'priority') {
  const results = list.items.map((it) => ({
    ...calculateOne(it.series, it.number),
    priority: validPriority(it.priority) ?? null,
    addedAt: it.addedAt ?? 0,
  }))
  if (order === 'best') return results.sort(compareBestFirst)
  const saved = list.order ?? {}
  const position = (r) => {
    const keys = saved[groupKey(r.priority)]
    if (!keys?.length) return null
    const i = keys.indexOf(plateKey(r))
    return i === -1 ? keys.length : i
  }
  return results.sort((a, b) => {
    const byPriority = priorityRank(a) - priorityRank(b)
    if (byPriority) return byPriority
    const pa = position(a)
    if (pa === null) return compareBestFirst(a, b) // group not arranged
    const pb = position(b)
    return pa - pb || a.addedAt - b.addedAt
  })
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
