import { useCallback, useMemo } from 'react'
import { useLocalStorage } from './useLocalStorage.js'
import {
  EMPTY_WISHLISTS,
  addToList,
  createList,
  defaultList,
  deleteList,
  listsWith,
  removeFromList,
  renameList,
  restoreToList,
  resetGroupOrder,
  setGroupOrder,
  setPriority,
} from './wishlist.js'

// Wishlists saved on this device (see wishlist.js for the shape and rules).
export function useWishlists() {
  const [stored, setState] = useLocalStorage('enn:wishlists', EMPTY_WISHLISTS)
  // Guard against anything odd left in storage.
  const state = Array.isArray(stored?.lists) ? stored : EMPTY_WISHLISTS

  const savedKeys = useMemo(() => {
    const keys = new Set()
    for (const l of state.lists) for (const it of l.items) keys.add(`${it.series}:${it.number}`)
    return keys
  }, [state])

  const isSaved = useCallback((plate) => savedKeys.has(`${plate.series}:${plate.number}`), [savedKeys])

  return {
    state,
    lists: state.lists,
    isSaved,
    listsWith: (plate) => listsWith(state, plate),
    defaultList: () => defaultList(state),
    create: (name, plate) => setState((s) => createList(s ?? EMPTY_WISHLISTS, name, plate)),
    add: (listId, plate) => setState((s) => addToList(s, listId, plate)),
    restore: (listId, entry) => setState((s) => restoreToList(s, listId, entry)),
    remove: (listId, plate) => setState((s) => removeFromList(s, listId, plate)),
    setPriority: (listId, plate, priority) => setState((s) => setPriority(s, listId, plate, priority)),
    setGroupOrder: (listId, group, keys) => setState((s) => setGroupOrder(s, listId, group, keys)),
    resetGroupOrder: (listId, group) => setState((s) => resetGroupOrder(s, listId, group)),
    rename: (listId, name) => setState((s) => renameList(s, listId, name)),
    removeList: (listId) => setState((s) => deleteList(s, listId)),
  }
}
