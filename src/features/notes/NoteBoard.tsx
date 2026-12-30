import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { LayoutGrid, PanelsTopLeft, Plus, Search, StickyNote as Paper, X } from 'lucide-react'
import { createNote, edge, noteHeight, noteWidth, putNote } from '../../domain/notes'
import type { Note } from '../../domain/model'
import StickyNote from './StickyNote'
import NoteDialog from './NoteDialog'

interface Props {
  notes: Note[]
  change: (notes: Note[], typing?: string) => void
}

const smallScreen = '(max-width: 700px)'
export default function NoteBoard({ notes, change }: Props) {
  const [grid, setGrid] = useState(() => matchMedia(smallScreen).matches)
  const [query, setQuery] = useState('')
  const [active, raise] = useState<string>()
  const [expanded, expand] = useState<string>()
  const [fresh, focus] = useState<string>()
  const scroll = useRef<HTMLDivElement>(null)
  const enlarged = notes.find((n) => n.id === expanded)
  const term = query.trim().toLocaleLowerCase()
  const board = !grid && !term
  const visible = term
    ? notes.filter((n) => n.text.toLocaleLowerCase().includes(term) || n.id === active)
    : notes
  const save = (note: Note, typing?: string) => change(putNote(notes, note), typing)

  useEffect(() => {
    const media = matchMedia(smallScreen)
    const resize = () => setGrid(media.matches)
    media.addEventListener('change', resize)
    return () => media.removeEventListener('change', resize)
  }, [])
  useLayoutEffect(() => {
    if (!fresh) return
    const el = scroll.current?.querySelector('textarea:focus')
    el?.closest('article')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    focus(undefined)
  }, [fresh])
  function search(q: string) {
    raise(undefined)
    setQuery(q)
    scroll.current?.scrollTo(0, 0)
  }
  function add(at?: { x: number; y: number }) {
    const note = createNote(notes, scroll.current!.clientWidth, at)
    setQuery('')
    raise(note.id)
    focus(note.id)
    change([note, ...notes])
  }
  function place(e: MouseEvent<HTMLDivElement>) {
    if (!board || e.target !== e.currentTarget) return
    const rect = e.currentTarget.getBoundingClientRect()
    add({
      x: Math.max(0, Math.round(e.clientX - rect.left - noteWidth / 2)),
      y: Math.max(0, Math.round(e.clientY - rect.top - 22)),
    })
  }
  const extent = board
    ? notes.reduce(
        (size, n) => ({
          width: Math.max(size.width, n.x + noteWidth + edge),
          height: Math.max(size.height, n.y + noteHeight + edge),
        }),
        { width: 0, height: 0 },
      )
    : undefined

  return (
    <section className="notes" aria-label="메모 보드">
      <header className="notes-toolbar">
        <h1>
          메모 보드 <small>{visible.length}</small>
        </h1>
        {board && <span>빈 곳을 두 번 눌러 메모를 붙이세요.</span>}
        <div className="search">
          <Search size={16} />
          <input
            type="search"
            placeholder="메모 검색"
            aria-label="메모 검색"
            value={query}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') search('')
            }}
          />
          {query ? (
            <button title="검색 지우기" onClick={() => search('')}>
              <X size={15} />
            </button>
          ) : (
            <kbd>/</kbd>
          )}
        </div>
        <div className="notes-layout">
          <button
            title="자유 배치"
            aria-pressed={board}
            onClick={() => {
              search('')
              setGrid(false)
            }}
          >
            <PanelsTopLeft size={17} />
          </button>
          <button
            title="격자 보기"
            aria-pressed={!board}
            onClick={() => {
              setGrid(true)
              scroll.current?.scrollTo(0, 0)
            }}
          >
            <LayoutGrid size={17} />
          </button>
        </div>
        <button className="btn primary" onClick={() => add()}>
          <Plus />새 메모
        </button>
      </header>
      <div ref={scroll} className="notes-scroll">
        <div className={board ? 'notes-canvas' : 'notes-grid'} style={extent} onDoubleClick={place}>
          {!notes.length ? (
            <button className="notes-empty" onClick={() => add()}>
              <Paper size={38} />
              <strong>첫 메모 붙이기</strong>
              <span>대사 한 줄, 장면의 이미지, 아직 이름 없는 생각까지</span>
            </button>
          ) : (
            !visible.length && <div className="empty">일치하는 메모가 없습니다.</div>
          )}
          {visible.map((note) => (
            <StickyNote
              key={note.id}
              note={note}
              board={board}
              save={save}
              raised={active === note.id}
              raise={() => raise(note.id)}
              focus={fresh === note.id}
              expand={() => expand(note.id)}
              remove={() => change(notes.filter((n) => n.id !== note.id))}
            />
          ))}
        </div>
      </div>
      {enlarged && (
        <NoteDialog note={enlarged} title="메모 편집" close={() => expand(undefined)} save={save} />
      )}
    </section>
  )
}
