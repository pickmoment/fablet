import { useState } from 'react'
import { ChevronRight, LibraryBig, Link2, Link2Off, Pencil, Plus, Search, X } from 'lucide-react'
import { kinds, type Kind, type Entity } from '../../domain/model'
import { Avatar, kindKeys, symbols } from '../../ui/shared'
import { answersFor, searchEntities, type Usage } from './materialIndex'
import './materialBoard.css'

interface Props {
  entities: Entity[]
  usage: Map<string, Usage[]>
  edit: (item: Entity | Kind) => void
  inspect: (entity: Entity) => void
}
export default function MaterialBoard({ entities, usage, edit, inspect }: Props) {
  const [kind, choose] = useState<Kind | 'all'>('all')
  const [q, search] = useState('')
  const [unused, toggle] = useState(false)
  const results = searchEntities(entities, q).filter((e) => !unused || !usage.has(e.id))
  const visible = results.filter((e) => kind === 'all' || kind === e.kind)
  const [previous, remember] = useState(entities.length)
  // Keep a newly created card visible even when the editor changed its category.
  if (previous !== entities.length) {
    remember(entities.length)
    if (previous < entities.length) {
      search('')
      toggle(false)
      if (kind !== 'all') choose(entities[entities.length - 1].kind)
    }
  }
  const categories = ['all', ...kindKeys] as const
  return (
    <section className="materials">
      <aside className="materials-nav" aria-label="재료 분류">
        <h2>재료 분류</h2>
        {categories.map((k) => {
          const Icon = k === 'all' ? LibraryBig : symbols[k]
          return (
            <button key={k} aria-pressed={kind === k} onClick={() => choose(k)}>
              <Icon size={17} className={k} />
              {k === 'all' ? '전체 재료' : kinds[k]}
              <small>{k === 'all' ? results.length : results.filter((e) => e.kind === k).length}</small>
            </button>
          )
        })}
      </aside>
      <div className="materials-body">
        <header>
          <h1>
            재료 보드 <small>{visible.length}</small>
          </h1>
          <div className="search">
            <Search size={16} />
            <input
              type="search"
              aria-label="재료 보드 검색"
              placeholder="이름, 설명, 설정 검색"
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
          <button className="btn materials-unused" aria-pressed={unused} onClick={() => toggle(!unused)}>
            <Link2Off />
            미연결
          </button>
          <button className="btn primary" onClick={() => edit(kind === 'all' ? 'character' : kind)}>
            <Plus />
            재료 추가
          </button>
        </header>
        <div className="materials-scroll" key={kind + q + unused}>
          {!visible.length && (
            <div className="empty">
              <p>
                {!entities.length
                  ? '첫 재료를 추가해 보세요.'
                  : q || unused
                    ? '조건에 맞는 재료가 없습니다.'
                    : kinds[kind as Kind] + ' 재료가 아직 없습니다.'}
              </p>
              {(q || unused) && (
                <button
                  className="btn"
                  onClick={() => {
                    search('')
                    toggle(false)
                  }}
                >
                  필터 초기화
                </button>
              )}
            </div>
          )}
          {kindKeys.map((k) => {
            const group = visible.filter((e) => e.kind === k)
            if (!group.length) return null
            const Icon = symbols[k]
            return (
              <section key={k} className="materials-group">
                <h2>
                  <Icon className={k} size={17} />
                  {kinds[k]}
                  <small>{group.length}</small>
                  <button className="icon-btn" title={kinds[k] + ' 추가'} onClick={() => edit(k)}>
                    <Plus />
                  </button>
                </h2>
                <div className="materials-grid">
                  {group.map((entity) => {
                    const answers = answersFor(entity)
                    const links = usage.get(entity.id) ?? []
                    return (
                      <article className="material-card" key={entity.id}>
                        <button
                          className="material-content"
                          aria-label={entity.name + ' 편집'}
                          onClick={() => edit(entity)}
                        >
                          <span className="mc-title">
                            <Avatar entity={entity} size={40} />
                            <strong>{entity.name}</strong>
                            <Pencil size={15} />
                          </span>
                          <span className="mc-description">
                            {entity.description || (!answers.length ? '설정 작성하기' : '')}
                          </span>
                          {answers.slice(0, 2).map(({ label, value }) => (
                            <span key={label} className="mc-answer">
                              <span>{label}</span>
                              <span>{value}</span>
                            </span>
                          ))}
                        </button>
                        <button
                          className="mc-links"
                          aria-label={entity.name + ' 연결 정보'}
                          onClick={() => inspect(entity)}
                        >
                          <Link2 size={14} />
                          연결된 씬 {links.length}개 <ChevronRight size={14} />
                        </button>
                      </article>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </section>
  )
}
