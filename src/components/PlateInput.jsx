import { firstBadPlateCell } from '../lib/numerology.js'
import { useLang } from '../lib/LangContext.jsx'
import { PlateFrame } from './Plate.jsx'

// AA99AA or AA99A: state letters, district digits, then a one- or
// two-letter series — RTOs vary on whether that suffix is one letter
// (e.g. TN09L) or two (e.g. TN09AB), so the 6th cell is optional.
const KIND = ['letter', 'letter', 'digit', 'digit', 'letter', 'letter']
const OPTIONAL_INDEX = 5

// `cellRefs` is owned by the form, so a failed check can focus the cell to fix.
export function PlateInput({ value, onChange, errorId, cellRefs: refs }) {
  const { t } = useLang()
  const chars = (value ?? '').padEnd(6, ' ').slice(0, 6).split('')
  const badCell = errorId ? firstBadPlateCell(value) : -1

  function setChar(i, raw) {
    const ch = raw.slice(-1)
    if (ch) {
      if (KIND[i] === 'letter' && !/[A-Za-z]/.test(ch)) return
      if (KIND[i] === 'digit' && !/[0-9]/.test(ch)) return
    }
    const next = chars.slice()
    next[i] = ch ? ch.toUpperCase() : ' '
    onChange(next.join('').trimEnd())
    if (ch && i < 5) refs.current[i + 1]?.focus()
  }

  function handleKeyDown(i, e) {
    if (e.key === 'Backspace' && !chars[i].trim() && i > 0) {
      refs.current[i - 1]?.focus()
    } else if (e.key === 'ArrowLeft' && i > 0) {
      e.preventDefault()
      refs.current[i - 1]?.focus()
    } else if (e.key === 'ArrowRight' && i < 5) {
      e.preventDefault()
      refs.current[i + 1]?.focus()
    }
  }

  function handlePaste(e) {
    e.preventDefault()
    const text = e.clipboardData
      .getData('text')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6)
    onChange(text)
  }

  // Capped by the plate's own width (cqi), so enlarged text can't push letters off it.
  const cellSize = 'h-[1.23em] w-[min(2.25rem,14.7cqi)] text-[min(3.25rem,21.2cqi)] sm:w-[min(2.5rem,14.7cqi)]'

  const nodes = []
  for (let i = 0; i < 6; i++) {
    if (i === 2 || i === 4) {
      nodes.push(<span key={`gap-${i}`} aria-hidden="true" className="w-[min(0.75rem,4.9cqi)] shrink-0 sm:w-[min(1rem,4.9cqi)]" />)
    }
    const isOptional = i === OPTIONAL_INDEX
    nodes.push(
      <input
        key={i}
        ref={(el) => (refs.current[i] = el)}
        value={chars[i].trim()}
        onChange={(e) => setChar(i, e.target.value)}
        onKeyDown={(e) => handleKeyDown(i, e)}
        onFocus={(e) => e.target.select()}
        aria-invalid={i === badCell ? true : undefined}
        aria-describedby={i === badCell ? errorId : undefined}
        inputMode={KIND[i] === 'digit' ? 'numeric' : 'text'}
        autoCapitalize="characters"
        autoComplete="off"
        maxLength={1}
        aria-label={t('plateCell', t(KIND[i] === 'letter' ? 'plateLetter' : 'plateDigit'), i + 1, isOptional)}
        // Cells read as plate lettering, not form boxes: no border, just an
        // underline that marks each slot — dashed on the optional sixth.
        className={`${cellSize} shrink-0 rounded-none border-b-[3px] bg-transparent text-center font-plate leading-none font-bold text-plate-ink focus:bg-plate-focus focus:outline-none ${
          i === badCell ? 'border-[#b42318]' : isOptional ? 'border-dashed border-[#9aa3ad]' : 'border-[#c9d0d8]'
        }`}
      />,
    )
  }

  return (
    <PlateFrame>
      <div className="flex items-center" onPaste={handlePaste}>
        {nodes}
      </div>
    </PlateFrame>
  )
}
