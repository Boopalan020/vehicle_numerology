import { useEffect } from 'react'

// Pop-ups (sheets, the wishlists page, "Why this number") keep keyboard focus
// inside while open, and hand it back to whatever opened them when they close.
//
// Pop-ups stack (a sheet over a wishlist over the wishlists page), so only the
// top-most one traps Tab. A pop-up that's hidden by CSS at this screen size —
// the phone-only detail sheet on a laptop — doesn't trap anything.

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

const stack = []

const shown = (el) => el.getClientRects().length > 0

function onKeyDown(e) {
  if (e.key !== 'Tab' || stack.length === 0) return
  const box = stack[stack.length - 1].current
  if (!box || !shown(box)) return
  const items = [...box.querySelectorAll(FOCUSABLE)].filter(shown)
  if (items.length === 0) return
  const first = items[0]
  const last = items[items.length - 1]
  const here = document.activeElement
  if (!box.contains(here)) {
    e.preventDefault()
    ;(e.shiftKey ? last : first).focus()
  } else if (e.shiftKey && here === first) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && here === last) {
    e.preventDefault()
    first.focus()
  }
}

if (typeof window !== 'undefined') window.addEventListener('keydown', onKeyDown)

export function useFocusTrap(ref, active = true) {
  useEffect(() => {
    if (!active) return
    const opener = document.activeElement
    stack.push(ref)
    return () => {
      const i = stack.lastIndexOf(ref)
      if (i !== -1) stack.splice(i, 1)
      // Back to the button that opened it, if it's still on the page.
      requestAnimationFrame(() => {
        const inAnother = stack.some((r) => r.current?.contains(document.activeElement))
        if (opener instanceof HTMLElement && opener.isConnected && opener !== document.body && !inAnother) {
          opener.focus({ preventScroll: true })
        }
      })
    }
  }, [ref, active])
}
