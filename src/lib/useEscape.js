import { useEffect, useRef } from 'react'

// Open layers — a sheet over a wishlist over the wishlists page over the
// results — close one at a time, top-most first, whether the viewer presses
// Escape, the phone's back button, or the layer's own ← / Close.
//
// Each layer, while open, registers here and adds one entry to the browser
// history (same address, so the About route is untouched). The back button
// then pops that entry and closes the top layer, like a native app. When a
// layer closes any other way, its history entry is taken back off quietly.

const stack = []
let ignorePops = 0
let pendingBack = 0

function onKey(e) {
  if (e.key !== 'Escape' || stack.length === 0) return
  e.preventDefault()
  stack[stack.length - 1].close()
}

function onPop(e) {
  if (ignorePops > 0) {
    ignorePops--
    return
  }
  const depth = e.state?.ennLayer ?? 0
  while (stack.length > depth) {
    const top = stack.pop()
    top.closedByHistory = true
    top.close()
  }
}

// Several layers can close in one go (deleting a list closes it and its
// menu); one history.go(-n) undoes all their entries with a single popstate.
function flushBack() {
  if (pendingBack === 0) return
  const n = pendingBack
  pendingBack = 0
  ignorePops++
  window.history.go(-n)
}

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', onKey)
  window.addEventListener('popstate', onPop)
}

export function useEscape(active, handler) {
  const ref = useRef(handler)
  useEffect(() => {
    ref.current = handler
  })
  useEffect(() => {
    if (!active) return
    const entry = { close: () => ref.current(), closedByHistory: false }
    stack.push(entry)
    window.history.pushState({ ...window.history.state, ennLayer: stack.length }, '')
    return () => {
      const i = stack.indexOf(entry)
      if (i !== -1) stack.splice(i, 1)
      if (!entry.closedByHistory) {
        pendingBack++
        queueMicrotask(flushBack)
      }
    }
  }, [active])
}
