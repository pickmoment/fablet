import { useRef, useState, type PointerEvent } from 'react'
import { GripHorizontal, Maximize2, Trash2 } from 'lucide-react'
import { Palette, type NoteProps } from './NoteDialog'
import { noteWidth, noteHeight } from '../../domain/notes'

interface Props extends NoteProps {
  board: boolean
  raised: boolean
  raise: () => void
  remove: () => void
  expand: () => void
  focus: boolean
}
type Point = { x: number; y: number }

export default function StickyNote({ note, save, board, raised, raise, remove, expand, focus }: Props) {
  const start = useRef<Point | null>(null)
  const [preview, move] = useState<Point>()
  const point = preview ?? note
  const position = (x: number, y: number) => ({
    x: Math.max(0, Math.round(x)),
    y: Math.max(0, Math.round(y)),
  })
  function dragPoint(e: PointerEvent<HTMLButtonElement>) {
    return position(note.x + e.clientX - start.current!.x, note.y + e.clientY - start.current!.y)
  }
  function commit(point: Point) {
    if (point.x !== note.x || point.y !== note.y) save({ ...note, ...point })
  }
  return (
    <article
      className="note-paper"
      data-paper={note.color}
      data-moving={!!preview}
      onPointerDown={raise}
      onFocus={raise}
      style={
        board
          ? {
              left: point.x,
              top: point.y,
              width: noteWidth,
              height: noteHeight,
              zIndex: raised ? 2 : undefined,
            }
          : undefined
      }
    >
      <header>
        {board && (
          <button
            className="note-grip"
            title="끌거나 방향키로 이동"
            aria-label="메모 이동"
            onPointerDown={(e) => {
              if (e.button !== 0 || !e.isPrimary) return
              start.current = { x: e.clientX, y: e.clientY }
              e.currentTarget.setPointerCapture(e.pointerId)
            }}
            onPointerMove={(e) => {
              if (start.current && e.currentTarget.hasPointerCapture(e.pointerId)) move(dragPoint(e))
            }}
            onPointerUp={(e) => {
              if (start.current && e.currentTarget.hasPointerCapture(e.pointerId)) commit(dragPoint(e))
              start.current = null
              move(undefined)
            }}
            onLostPointerCapture={() => {
              start.current = null
              move(undefined)
            }}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 50 : 10
              const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
              const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
              if (!dx && !dy) return
              e.preventDefault()
              commit(position(note.x + dx, note.y + dy))
              const el = e.currentTarget
              requestAnimationFrame(() =>
                el.parentElement?.parentElement?.scrollIntoView({ block: 'nearest', inline: 'nearest' }),
              )
            }}
          >
            <GripHorizontal size={20} />
          </button>
        )}
        <button
          className="note-tool"
          title="메모 삭제"
          onClick={() => {
            if (!note.text.trim() || confirm('이 메모를 삭제할까요?')) remove()
          }}
        >
          <Trash2 size={15} />
        </button>
      </header>
      <textarea
        aria-label="메모 내용"
        placeholder="떠오른 생각을 적어 두세요."
        autoFocus={focus}
        value={note.text}
        onChange={(e) => save({ ...note, text: e.target.value }, note.id)}
      />
      <footer>
        <Palette note={note} save={save} />
        <button className="note-tool" title="메모 크게 보기" onClick={expand}>
          <Maximize2 size={15} />
        </button>
      </footer>
    </article>
  )
}
