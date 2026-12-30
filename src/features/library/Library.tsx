import { useState, useCallback, useRef, useEffect } from 'react'
import { ChevronDown, Plus, Search, PanelLeftClose, CircleHelp, Settings2, X, LibraryBig } from 'lucide-react'
import { kinds, type Entity, type Kind, type Scene } from '../../domain/model'
import { MaterialTooltip } from './MaterialInfo'
import { searchEntities, type Usage } from './materialIndex'
import { symbols, Avatar, kindKeys } from '../../ui/shared'
import './library.css'

interface Props {
  entities: Entity[]
  create: (kind: Kind) => void
  browse: () => void
  inspect: (entity: Entity) => void
  current?: Scene
  usage: Map<string, Usage[]>
  close: () => void
  help: () => void
  projects: () => void
}
export default function Library({
  entities,
  create,
  browse,
  inspect,
  current,
  usage,
  close,
  help,
  projects,
}: Props) {
  const [q, search] = useState('')
  const [hidden, toggle] = useState<Kind[]>(['event', 'relation', 'rule'])
  const matches = searchEntities(entities, q)
  const [target, point] = useState<{ id: string; anchor: HTMLElement }>()
  const active = matches.find((e) => e.id === target?.id)
  const timeout = useRef<number>(undefined)
  const keep = useCallback(() => window.clearTimeout(timeout.current), [])
  const hide = useCallback(() => {
    keep()
    point(undefined)
  }, [keep])
  useEffect(() => () => window.clearTimeout(timeout.current), [])
  const leave = () => {
    keep()
    timeout.current = window.setTimeout(hide, 130)
  }
  function preview(e: Entity, anchor: HTMLElement) {
    keep()
    point({ id: e.id, anchor })
  }
  return (
    <aside className="library side">
      <header className="side-header">
        <h2>재료 라이브러리</h2>
        <button className="icon-btn" title="라이브러리 접기" onClick={close}>
          <PanelLeftClose />
        </button>
      </header>
      <div className="search">
        <Search size={16} />
        <input
          aria-label="재료 검색"
          placeholder="재료 검색"
          value={q}
          onChange={(e) => search(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') search('')
          }}
        />
        {q ? (
          <button title="검색 지우기" onClick={() => search('')}>
            <X size={14} />
          </button>
        ) : (
          <kbd>/</kbd>
        )}
      </div>
      <div className="lib-scroll">
        {kindKeys.map((k) => {
          const Icon = symbols[k]
          const entries = matches.filter((e) => e.kind === k)
          const open = q ? true : !hidden.includes(k)
          if (!entries.length && q) return null
          return (
            <section key={k}>
              <div className="lib-heading">
                <button
                  aria-expanded={open}
                  onClick={() => {
                    hide()
                    toggle(open ? [...hidden, k] : hidden.filter((x) => x !== k))
                  }}
                >
                  <ChevronDown className={open ? '' : 'folded'} size={14} />
                  <Icon size={16} className={k} />
                  {kinds[k]} <small>{entries.length}</small>
                </button>
                <button className="icon-btn" title={kinds[k] + ' 추가'} onClick={() => create(k)}>
                  <Plus />
                </button>
              </div>
              {open &&
                entries.map((e) => (
                  <button
                    className="lib-row"
                    key={e.id}
                    draggable
                    aria-describedby={active === e ? 'material-tooltip' : undefined}
                    aria-haspopup="dialog"
                    onPointerEnter={(ev) => {
                      if (ev.pointerType !== 'touch' && !ev.buttons) preview(e, ev.currentTarget)
                    }}
                    onPointerLeave={leave}
                    onFocus={(ev) => {
                      if (ev.currentTarget.matches(':focus-visible')) preview(e, ev.currentTarget)
                    }}
                    onBlur={hide}
                    onDragStart={(ev) => {
                      hide()
                      ev.dataTransfer.setData('application/x-material', e.id)
                      ev.dataTransfer.effectAllowed = 'copy'
                    }}
                    onClick={() => {
                      hide()
                      inspect(e)
                    }}
                  >
                    <Avatar entity={e} size={k === 'item' ? 24 : 29} />
                    <span>{e.name}</span>
                    {k === 'character' && e.description.length <= 6 && <small>{e.description}</small>}
                  </button>
                ))}
              {open && !entries.length && (
                <button className="lib-empty" onClick={() => create(k)}>
                  + {kinds[k]} 만들기
                </button>
              )}
            </section>
          )
        })}
        {q && !matches.length && <p className="empty">검색 결과가 없습니다.</p>}
      </div>
      {target && active && (
        <MaterialTooltip
          key={active.id}
          anchor={target.anchor}
          entity={active}
          current={current}
          uses={usage.get(active.id) ?? []}
          hide={hide}
          keep={keep}
          leave={leave}
        />
      )}
      <button className="btn library-board-link" onClick={browse}>
        <LibraryBig />
        재료 보드 열기
      </button>
      <footer>
        <button onClick={projects}>
          <Settings2 />
          작품 관리
        </button>
        <button title="도움말" onClick={help}>
          <CircleHelp />
        </button>
      </footer>
    </aside>
  )
}
