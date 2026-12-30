import { useState, useLayoutEffect, useRef } from 'react'
import StructureDialog, { type SectionEdit } from './StructureDialog'
import {
  List,
  LayoutGrid,
  Plus,
  ChevronDown,
  SlidersHorizontal,
  Ellipsis,
  Layers3,
  Image as ImageIcon,
  Trash2,
} from 'lucide-react'
import { allScenes, type Project, type Scene, type Chapter, uid, statuses } from '../../domain/model'
import { newScene, newChapter } from '../../domain/factory'
import { linkEntity, placeScene } from '../../domain/structure'
import { NameDialog } from '../../ui/shared'
import SceneCard, { type ImageMode } from './SceneCard'
import type { Edit } from './SceneForm'
import './board.css'

interface Props {
  project: Project
  scene?: Scene
  issues: string[]
  select: (id: string) => void
  write: (id: string) => void
  commit: (p: Project) => void
  edit: (edit: Edit) => void
}
type Title = { title: string; initial?: string; save: (title: string) => void }

export default function Board({ project: p, scene, issues, select, write, commit, edit }: Props) {
  const [list, layout] = useState(() => localStorage.getItem('fablet-board-layout') === 'list')
  const [images, setImages] = useState<ImageMode>(() => {
    const saved = localStorage.getItem('fablet-board-images')
    return saved === 'hidden' || saved === 'cover' ? saved : 'thumb'
  })
  function changeLayout(isList: boolean) {
    localStorage.setItem('fablet-board-layout', isList ? 'list' : 'grid')
    layout(isList)
  }
  const [hidden, toggle] = useState<string[]>([])
  const [title, setTitle] = useState<Title>()
  const [section, editSection] = useState<SectionEdit>()
  const board = useRef<HTMLDivElement>(null)
  const [filter, setFilter] = useState('')
  const [showFilter, filters] = useState(false)
  const scenes = allScenes(p)
  const chapters = p.acts.flatMap((a) => a.chapters)
  const activeChapter = chapters.find((c) => c.scenes.includes(scene!))
  useLayoutEffect(() => {
    if (!scene) return
    if (activeChapter)
      toggle((prev) =>
        prev.includes(activeChapter.id) ? prev.filter((id) => id !== activeChapter.id) : prev,
      )
    if (filter && filter !== scene.status && !(filter === '진단 있음' && issues.includes(scene.id)))
      setFilter('')
    const frame = requestAnimationFrame(() =>
      board.current?.querySelector('.selected')?.scrollIntoView({ block: 'nearest' }),
    )
    return () => cancelAnimationFrame(frame)
  }, [scene?.id, activeChapter?.id])
  function addChapter(id: string) {
    setTitle({
      title: '챕터 추가',
      save: (name) =>
        commit({
          ...p,
          acts: p.acts.map((a) => (a.id === id ? { ...a, chapters: [...a.chapters, newChapter(name)] } : a)),
        }),
    })
  }
  function addAct() {
    setTitle({
      title: '막 추가',
      save: (name) =>
        commit({ ...p, acts: [...p.acts, { id: uid(), title: name, chapters: [newChapter('새 챕터')] }] }),
    })
  }
  function create(c?: Chapter) {
    if (!c) return p.acts.length ? addChapter(p.acts[0].id) : addAct()
    setFilter('')
    toggle(hidden.filter((id) => id !== c.id))
    edit({ chapter: c.id, scene: newScene(), create: true })
  }
  function move(id: string, c: Chapter, index?: number) {
    const s = scenes.find((x) => x.id === id)
    if (s) {
      commit(placeScene(p, s, c.id, index))
      select(id)
    }
  }
  return (
    <div className="board" ref={board}>
      <div className="board-tools">
        <h1>스토리보드</h1>
        <div className="board-actions">
          <div className="switch">
            <button aria-pressed={!list} title="카드 보기" onClick={() => changeLayout(false)}>
              <LayoutGrid />
            </button>
            <button aria-pressed={list} title="목록 보기" onClick={() => changeLayout(true)}>
              <List />
            </button>
          </div>
          <label className="btn image-mode" title="씬 이미지 표시">
            <ImageIcon />
            <span>{{ hidden: '숨김', thumb: '썸네일', cover: '커버' }[images]}</span>
            <ChevronDown />
            <select
              aria-label="씬 이미지 표시"
              value={images}
              onChange={(e) => {
                localStorage.setItem('fablet-board-images', e.target.value)
                setImages(e.target.value as ImageMode)
              }}
            >
              <option value="hidden">이미지 숨김</option>
              <option value="thumb">작은 썸네일</option>
              <option value="cover">큰 커버</option>
            </select>
          </label>
          <button
            className={'btn filter-btn' + (filter ? ' active' : '')}
            aria-expanded={showFilter}
            title="필터"
            onClick={() => filters(!showFilter)}
          >
            <SlidersHorizontal />
            <span>필터</span>
          </button>
          <button
            className="btn primary"
            onClick={() => create(chapters.find((c) => c.scenes.includes(scene!)) || chapters.at(-1))}
          >
            <Plus />씬 추가
          </button>
        </div>
      </div>
      {showFilter && (
        <div className="filters">
          {['', ...statuses, '진단 있음'].map((f) => (
            <button key={f} aria-pressed={f === filter} onClick={() => setFilter(f)}>
              {f || '전체'}
            </button>
          ))}
        </div>
      )}
      {p.acts.map((a, ai) => (
        <section className="act" key={a.id}>
          <div className="act-title">
            <button title="막 편집" onClick={() => editSection({ act: a })}>
              <Layers3 size={16} />
              {ai + 1}막<span>/</span>
              {a.title}
            </button>
            {!a.chapters.length && (
              <button
                title="막 삭제"
                onClick={() => commit({ ...p, acts: p.acts.filter((act) => act.id !== a.id) })}
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
          {a.chapters.map((c, ci) => {
            const open = !hidden.includes(c.id)
            const visible = c.scenes.filter(
              (s) => !filter || filter === s.status || (filter === '진단 있음' && issues.includes(s.id)),
            )
            return (
              <section
                key={c.id}
                className="chapter"
                onDragOver={(e) => {
                  if (e.dataTransfer.types.includes('application/x-scene')) e.preventDefault()
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  move(e.dataTransfer.getData('application/x-scene'), c)
                }}
              >
                <div className="chapter-bar">
                  <button
                    aria-expanded={open}
                    onClick={() => toggle(open ? [...hidden, c.id] : hidden.filter((id) => id !== c.id))}
                  >
                    <ChevronDown className={open ? '' : 'folded'} size={17} />
                    <strong>{ci + 1}장</strong>
                    <span>{c.title}</span>
                    <small>{visible.length}</small>
                  </button>
                  <hr />
                  <button className="icon-btn" title="이 챕터에 씬 추가" onClick={() => create(c)}>
                    <Plus />
                  </button>
                  <button
                    className="icon-btn"
                    title="챕터 편집"
                    onClick={() => editSection({ act: a, chapter: c })}
                  >
                    <Ellipsis />
                  </button>
                  {!c.scenes.length && (
                    <button
                      className="icon-btn"
                      title="챕터 삭제"
                      onClick={() =>
                        commit({
                          ...p,
                          acts: p.acts.map((act) =>
                            act.id === a.id
                              ? { ...a, chapters: a.chapters.filter((ch) => ch.id !== c.id) }
                              : act,
                          ),
                        })
                      }
                    >
                      <Trash2 />
                    </button>
                  )}
                </div>
                {open && (
                  <div className={list ? 'cards as-list' : 'cards'}>
                    {visible.map((s) => (
                      <SceneCard
                        key={s.id}
                        images={images}
                        number={scenes.indexOf(s) + 1}
                        entities={p.entities}
                        selected={s.id === scene?.id}
                        scene={s}
                        issue={issues.includes(s.id)}
                        select={() => select(s.id)}
                        write={() => write(s.id)}
                        edit={() => edit({ chapter: c.id, scene: s })}
                        drop={(id, link) => {
                          if (link) {
                            commit(linkEntity(p, s.id, id))
                            select(s.id)
                          } else move(id, c, c.scenes.indexOf(s))
                        }}
                      />
                    ))}
                    {!visible.length &&
                      (filter ? (
                        <div className="empty">필터에 맞는 씬이 없습니다.</div>
                      ) : (
                        <button className="add-line" onClick={() => create(c)}>
                          <Plus size={16} />씬 추가
                        </button>
                      ))}
                  </div>
                )}
              </section>
            )
          })}
          <button className="add-line" onClick={() => addChapter(a.id)}>
            <Plus size={16} />
            챕터 추가
          </button>
        </section>
      ))}
      <button className="add-line" onClick={addAct}>
        <Plus size={16} />막 추가
      </button>
      {section && (
        <StructureDialog
          target={section}
          project={p}
          close={() => editSection(undefined)}
          save={(next) => {
            commit(next)
            editSection(undefined)
          }}
        />
      )}
      {title && (
        <NameDialog
          {...title}
          onSave={(t) => {
            title.save(t)
            setTitle(undefined)
          }}
          onClose={() => setTitle(undefined)}
        />
      )}
    </div>
  )
}
