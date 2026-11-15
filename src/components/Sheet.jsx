import { useEffect, useRef } from 'react'
import { useEscape } from '../lib/useEscape.js'
import { useFocusTrap } from '../lib/useFocusTrap.js'

// Bottom sheet on phones, a centred dialog from 640px up. Escape and the
// backdrop close it. Focus moves in once, on open — not on every parent
// re-render, which would steal focus mid-typing.
export function Sheet({ labelledBy, onClose, children, z = 'z-[60]', initialFocus }) {
  const closeRef = useRef(onClose)
  const boxRef = useRef(null)
  useFocusTrap(boxRef)
  useEffect(() => {
    closeRef.current = onClose
  })

  useEscape(true, () => closeRef.current())

  useEffect(() => {
    initialFocus?.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div ref={boxRef} className={`fixed inset-0 ${z} flex items-end justify-center sm:items-center sm:p-6`} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
      <div className="absolute inset-0 bg-black/45" onClick={() => closeRef.current()} />
      <div className="relative z-10 flex max-h-[92vh] w-full flex-col gap-4 overflow-y-auto overscroll-contain rounded-t-[22px] bg-surface px-5 pt-5 pb-6 sm:max-w-md sm:rounded-2xl">
        {children}
      </div>
    </div>
  )
}

export const sheetButton =
  'min-h-11 rounded-full border border-border-strong bg-surface px-4 text-[15px] font-semibold text-foreground'
export const sheetPrimary =
  'min-h-11 rounded-full bg-accent px-5 text-[15px] font-extrabold text-accent-foreground disabled:opacity-50'
