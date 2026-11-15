import { useState } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { formatNumber, spacedSeries } from '../lib/numerology.js'
import { plateKey } from '../lib/wishlist.js'
import { useLang } from '../lib/LangContext.jsx'
import { Verdict } from './Verdict.jsx'

// Arrange: your own order inside one priority group. Loaded only when someone
// taps Arrange, so the drag library costs everyone else nothing.
//
// Rows are compact so a whole group fits on a phone screen. Only the ⠿ handle
// starts a drag (it has touch-action: none), so scrolling the page elsewhere
// never picks a row up. ↑ ↓ do the same one step at a time, for anyone who
// finds dragging fiddly, and for keyboards and screen readers.

const plateText = (r) => `${spacedSeries(r.series)} ${formatNumber(r.number)}`
const onlyVertical = ({ transform }) => ({ ...transform, x: 0 })

function Arrow({ up }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={up ? 'M3 9l4-4 4 4' : 'M3 5l4 4 4-4'} />
    </svg>
  )
}

function Grip() {
  return (
    <svg width="16" height="18" viewBox="0 0 16 18" fill="currentColor" aria-hidden="true">
      {[3, 9, 15].flatMap((y) => [5, 11].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.7" />))}
    </svg>
  )
}

function Row({ id, result, index, total, onMove }) {
  const { t } = useLang()
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id })
  const name = plateText(result)
  const step = 'grid h-8 w-11 place-items-center rounded-lg text-foreground disabled:opacity-25'
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`flex items-center gap-2 border-b border-border bg-surface py-1.5 pr-1.5 pl-3 last:border-b-0 ${
        isDragging ? 'relative z-10 rounded-xl shadow-[0_10px_28px_rgba(22,24,29,0.28)]' : ''
      }`}
    >
      <span className="w-6 shrink-0 text-[17px] font-extrabold tabular-nums">{index + 1}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-plate text-[19px] leading-tight font-bold tracking-[0.03em] whitespace-nowrap">{name}</span>
        <Verdict band={result.band} className="text-[14px]" />
      </span>
      <span className="flex shrink-0 flex-col">
        <button type="button" data-move={`${id}:up`} disabled={index === 0} onClick={() => onMove(index, index - 1, 'up')} aria-label={t('moveUp', name)} className={step}>
          <Arrow up />
        </button>
        <button type="button" data-move={`${id}:down`} disabled={index === total - 1} onClick={() => onMove(index, index + 1, 'down')} aria-label={t('moveDown', name)} className={step}>
          <Arrow />
        </button>
      </span>
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={t('dragHandle', name)}
        className={`grid h-11 w-11 shrink-0 touch-none place-items-center rounded-full text-muted hover:text-foreground ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      >
        <Grip />
      </button>
    </li>
  )
}

export default function ArrangeGroup({ results, custom, onChange, onReset }) {
  const { t } = useLang()
  const ids = results.map(plateKey)
  const byId = new Map(results.map((r) => [plateKey(r), r]))
  const name = (id) => plateText(byId.get(id))
  const [said, setSaid] = useState('')
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const announcements = {
    onDragStart: ({ active }) => t('arrangePicked', name(active.id), ids.indexOf(active.id) + 1, ids.length),
    onDragOver: ({ active, over }) => (over ? t('arrangeMoved', name(active.id), ids.indexOf(over.id) + 1, ids.length) : undefined),
    onDragEnd: ({ active, over }) => (over ? t('arrangeMoved', name(active.id), ids.indexOf(over.id) + 1, ids.length) : undefined),
    onDragCancel: ({ active }) => t('arrangeCancelled', name(active.id), ids.indexOf(active.id) + 1),
  }

  // ↑ ↓: move one place, then keep focus on the same arrow of the moved row.
  function move(from, to, dir) {
    if (to < 0 || to >= ids.length) return
    onChange(arrayMove(ids, from, to))
    setSaid(t('arrangeMoved', name(ids[from]), to + 1, ids.length))
    const id = ids[from]
    requestAnimationFrame(() => {
      const again = document.querySelector(`[data-move="${id}:${dir}"]`)
      const other = document.querySelector(`[data-move="${id}:${dir === 'up' ? 'down' : 'up'}"]`)
      ;(again && !again.disabled ? again : other)?.focus()
    })
  }

  function handleDragEnd({ active, over }) {
    if (!over || active.id === over.id) return
    onChange(arrayMove(ids, ids.indexOf(active.id), ids.indexOf(over.id)))
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-[15px] text-muted">{t('arrangeHint')}</p>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[onlyVertical]}
        onDragStart={() => navigator.vibrate?.(10)}
        onDragEnd={handleDragEnd}
        accessibility={{ announcements, screenReaderInstructions: { draggable: t('arrangeInstructions') } }}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <ol className="m-0 list-none rounded-2xl border-2 border-foreground p-0">
            {ids.map((id, i) => (
              <Row key={id} id={id} result={byId.get(id)} index={i} total={ids.length} onMove={move} />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
      {custom && (
        <button type="button" onClick={onReset} className="min-h-11 self-start font-semibold text-muted underline underline-offset-4 hover:text-foreground">
          {t('arrangeReset')}
        </button>
      )}
    </div>
  )
}
