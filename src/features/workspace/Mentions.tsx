import { useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import { AtSign, Check, Search } from 'lucide-react'
import { kinds, type Entity } from '../../domain/model'

type SearchRange = { start: number; end: number; query: string; typed: boolean }

function normalize(value: string) {
  return value.toLowerCase().replaceAll(/\s/g, '')
}

export function useMentions(
  editor: RefObject<HTMLTextAreaElement | null>,
  scene: { body: string; refs: string[] },
  entities: Entity[],
  update: (patch: { body: string; refs: string[] }) => void,
) {
  const [range, setRange] = useState<SearchRange>()
  const [active, setActive] = useState(0)
  const menu = useRef<HTMLDivElement>(null)
  const pending = useRef<number>(undefined)
  const matches = range ? entities.filter((e) => normalize(e.name).includes(normalize(range.query))) : []

  function type(input: HTMLTextAreaElement) {
    const end = input.selectionStart
    const match = /(?:^|[^a-zA-Z0-9._+-])@([^@\s]{0,48})$/u.exec(
      input.value.slice(Math.max(0, end - 50), end),
    )
    setActive(0)
    setRange(match ? { start: end - match[1].length - 1, end, query: match[1], typed: true } : undefined)
  }

  function open() {
    const input = editor.current!
    setActive(0)
    setRange({ start: input.selectionStart, end: input.selectionEnd, query: '', typed: false })
  }

  function choose(entity: Entity) {
    if (!range) return
    const body = scene.body.slice(0, range.start) + entity.name + scene.body.slice(range.end)
    const refs = scene.refs.includes(entity.id) ? scene.refs : [...scene.refs, entity.id]
    pending.current = range.start + entity.name.length
    setRange(undefined)
    update({ body, refs })
  }

  useLayoutEffect(() => {
    if (pending.current !== undefined && editor.current) {
      editor.current.focus({ preventScroll: true })
      editor.current.setSelectionRange(pending.current, pending.current)
      pending.current = undefined
    }
  })

  useLayoutEffect(() => {
    menu.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [active, range])

  function onKeyDown(event: KeyboardEvent) {
    if (!range || event.nativeEvent.isComposing || event.keyCode === 229) return
    const key = event.key
    if (key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      setRange(undefined)
      editor.current?.focus({ preventScroll: true })
    } else if (matches.length && (key === 'ArrowDown' || key === 'ArrowUp')) {
      event.preventDefault()
      setActive((active + matches.length + (key === 'ArrowDown' ? 1 : -1)) % matches.length)
    } else if (key === 'Enter' && matches[active]) {
      event.preventDefault()
      choose(matches[active])
    } else if (['Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key) && range.typed) {
      setRange(undefined)
    }
  }

  const popup = range && (
    <div className="fw-mentions" ref={menu}>
      {range.typed ? (
        <div>
          <AtSign size={14} />
          {range.query || '연결할 재료 선택'}
        </div>
      ) : (
        <label>
          <Search size={15} />
          <input
            autoFocus
            aria-label="재료 검색"
            placeholder="재료 검색"
            value={range.query}
            onKeyDown={onKeyDown}
            onChange={(e) => {
              setActive(0)
              setRange({ ...range, query: e.target.value })
            }}
          />
        </label>
      )}
      <section role="listbox" aria-label="재료 연결">
        {matches.map((entity, index) => (
          <button
            key={entity.id}
            role="option"
            aria-selected={active === index}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => choose(entity)}
          >
            <span>{kinds[entity.kind]}</span>
            <strong>{entity.name}</strong>
            {scene.refs.includes(entity.id) && <Check size={15} aria-label="이미 연결됨" />}
          </button>
        ))}
        {!matches.length && <p>일치하는 재료가 없습니다.</p>}
      </section>
    </div>
  )
  return { type, open, onKeyDown, popup, close: () => setRange(undefined) }
}
