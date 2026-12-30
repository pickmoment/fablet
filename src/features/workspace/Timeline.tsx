import { useLayoutEffect, useRef, useState } from 'react'
import { BookOpen, Check, Clock3, History, PenLine, RotateCcw, Waypoints } from 'lucide-react'
import { actions, allScenes, type Scene, type UpdateScene } from '../../domain/model'
import { worldOrder } from '../review/diagnose'
import { blockLabel, orderedChanges } from '../../domain/beats'
import { sceneIndex, type WorkspaceProps } from './context'
import './timeline.css'

function WorldTime({ scene, position, update }: { scene: Scene; position: number; update: UpdateScene }) {
  const [value, setValue] = useState(scene.time?.toString() ?? '')
  const changed = (scene.time?.toString() ?? '') !== value
  return (
    <form
      className="ft-time"
      onSubmit={(event) => {
        event.preventDefault()
        if (changed) update({ time: value.trim() ? Number(value) : undefined })
      }}
    >
      <label>
        <Clock3 size={14} /> 세계 시간
        <input
          type="number"
          step="any"
          value={value}
          placeholder={String(position)}
          onChange={(event) => setValue(event.target.value)}
        />
      </label>
      <button className="icon-btn" title="시간 적용" type="submit" disabled={!changed}>
        <Check size={16} />
      </button>
      <button
        className="icon-btn"
        type="button"
        title="서술 순서에 맞춰 초기화"
        disabled={!value && scene.time === undefined}
        onClick={() => {
          setValue('')
          update({ time: undefined })
        }}
      >
        <RotateCcw size={14} />
      </button>
    </form>
  )
}

export function Timeline({ project, scene, onSelect, onWrite, update }: WorkspaceProps) {
  const [world, setWorld] = useState(true)
  const [changesOnly, setChangesOnly] = useState(false)
  const selected = useRef<HTMLElement>(null)
  const index = sceneIndex(project)
  const scenes = allScenes(project)
  const rows = (world ? worldOrder(scenes) : scenes)
    .map((s) => ({ s, events: orderedChanges(s) }))
    .filter(({ events }) => !changesOnly || events.length)
  const names = new Map(project.entities.map((e) => [e.id, e.name]))
  const total = rows.reduce((n, { events }) => n + events.length, 0)

  useLayoutEffect(() => {
    selected.current?.scrollIntoView({ block: 'nearest' })
  }, [scene.id, scene.time, world, changesOnly])

  return (
    <section className="ft-timeline" aria-label="타임라인">
      <header>
        <div className="ft-heading">
          <h1>타임라인</h1>
          <span>
            씬 {scenes.length}개 · 변화 {total}개
          </span>
        </div>
        <div className="ft-options">
          <div className="ft-orders" role="group" aria-label="정렬 기준">
            <button aria-pressed={!world} onClick={() => setWorld(false)}>
              <BookOpen size={15} />
              서술 순서
            </button>
            <button aria-pressed={world} onClick={() => setWorld(true)}>
              <Clock3 size={15} />
              세계 시간
            </button>
          </div>
          <button
            className="ft-filter"
            aria-pressed={changesOnly}
            onClick={() => setChangesOnly(!changesOnly)}
          >
            <Waypoints size={15} />
            변화만 보기
          </button>
        </div>
        <p>
          {world
            ? '세계 시간은 작은 수부터 정렬됩니다. 비워 두면 씬 번호를 따릅니다.'
            : '독자가 읽는 순서입니다. 씬 순서는 보드에서 바꿀 수 있습니다.'}
        </p>
      </header>
      <div className="ft-scroll">
        {rows.map(({ s, events }) => {
          const active = s.id === scene.id
          const { position, number, chapter } = index.get(s.id)!
          const time = s.time ?? position
          return (
            <article key={s.id} ref={active ? selected : null} className={active ? 'ft-current' : undefined}>
              <div className="ft-axis">
                <span>{world ? '시간' : '씬'}</span>
                <strong title={String(world ? time : number)}>{world ? time : number}</strong>
              </div>
              <div className="ft-track" />
              <div className="ft-card">
                <button className="ft-scene" aria-current={active} onClick={() => onSelect(s.id)}>
                  <span className="ft-preview">
                    {s.image && <img src={s.image} loading="lazy" alt="" />}
                    <span>
                      <small>
                        {world ? '씬 ' + number : '시간 ' + time} <i>·</i> {chapter}
                      </small>
                      <strong>{s.title || '제목 없는 씬'}</strong>
                    </span>
                  </span>
                  {s.summary && <span className="ft-summary">{s.summary}</span>}
                  {events.length > 0 && (
                    <span className="ft-events">
                      {events.map(({ change, block, position }) => (
                        <span
                          key={position + ':' + change.id}
                          data-action={change.action}
                          title={block?.kind === 'beat' ? block.text : undefined}
                        >
                          {block && blockLabel(block, position - 1) + ' · '}
                          {change.actorId && names.get(change.actorId) + ' · '}
                          {names.get(change.entityId)} <b>{actions[change.action]}</b>
                        </span>
                      ))}
                    </span>
                  )}
                </button>
                {active && (
                  <div className="ft-details">
                    <WorldTime key={s.time ?? 'auto'} scene={s} position={position} update={update} />
                    <button className="btn" onClick={() => onWrite(s.id)}>
                      <PenLine size={14} />
                      집필
                    </button>
                  </div>
                )}
              </div>
            </article>
          )
        })}
        {!rows.length && (
          <div className="ft-empty">
            <History size={26} />
            <p>아직 기록한 상태 변화가 없습니다.</p>
            <button className="btn" onClick={() => setChangesOnly(false)}>
              전체 씬 보기
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
