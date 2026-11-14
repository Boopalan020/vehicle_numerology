// Named wishlists: "Dad's Innova", "My new bike". Each holds plate numbers
// from any series. Only the plate (series + number) and when it was added
// are stored — verdict, fancy pattern and availability are worked out again
// whenever a list is shown, so they always match the current rules and the
// latest Parivahan paste.
//
// State shape (saved on this device under "enn:wishlists"):
//   { lists: [{ id, name, createdAt, updatedAt, items: [{ series, number, addedAt }] }], lastUsedId }
// Every function here is pure and returns a new state.

import { calculateOne, compareBestFirst } from './numerology.js'

export const EMPTY_WISHLISTS = { lists: [], lastUsedId: null }
export const NAME_MAX = 40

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
  const items = plate ? [{ series: plate.series, number: plate.number, addedAt: now }] : []
  return {
    lists: [...state.lists, { id, name: cleanName(name), createdAt: now, updatedAt: now, items }],
    lastUsedId: id,
  }
}

export function addToList(state, listId, { series, number }, now = Date.now()) {
  const next = mapList(state, listId, (l) =>
    l.items.some((it) => samePlate(it, series, number))
      ? l
      : { ...l, updatedAt: now, items: [...l.items, { series, number, addedAt: now }] },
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

/** A list's plates as full results, luckiest first. */
export function listResults(list) {
  return list.items.map((it) => calculateOne(it.series, it.number)).sort(compareBestFirst)
}

/**
 * Counts for a list's summary line. `availableBySeries` is the saved
 * Parivahan pastes ({ [series]: { numbers, updatedAt } }).
 */
export function summarizeList(results, availableBySeries = {}) {
  let lucky = 0
  let available = 0
  for (const r of results) {
    if (r.band.key === 'miga' || r.band.key === 'adhishtam') lucky++
    if (availableBySeries[r.series]?.numbers?.includes(r.number)) available++
  }
  return { count: results.length, lucky, available }
}
