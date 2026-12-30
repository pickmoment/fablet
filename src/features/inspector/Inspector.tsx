import { useState } from 'react'
import {
  Plus,
  PenLine,
  Link2,
  Activity,
  X,
  ChevronDown,
  SquarePen,
  ArrowRight,
  ArrowUpRight,
  Sprout,
  PanelRightClose,
} from 'lucide-react'
import {
  actions,
  kinds,
  statuses,
  type Entity,
  type Change,
  type Scene,
  type Project,
  type UpdateScene,
} from '../../domain/model'
import { Avatar, kindKeys, symbols } from '../../ui/shared'
import Modal from '../../ui/Modal'
import { blockLabel, orderedChanges, sceneRefs, updateBlock } from '../../domain/beats'
import BlockList from '../beats/BlockList'
import ChangeDialog from './ChangeDialog'
import './inspector.css'

interface Props {
  project: Project
  scene: Scene
  number: number
  update: UpdateScene
  write: () => void
  close: () => void
  edit: () => void
  inspectEntity: (e: Entity) => void
  writing: boolean
}
export default function Inspector({
  project: p,
  scene: s,
  number,
  update,
  write,
  close,
  edit,
  inspectEntity,
  writing,
}: Props) {
  const [change, showChange] = useState<Change | 'new'>()
  const [link, showLink] = useState(false)
  const entity = (id: string) => p.entities.find((e) => e.id === id)!
  const linked = sceneRefs(s).map(entity).filter(Boolean)
  const events = orderedChanges(s)
  const owner = events.find((row) => row.change === change)?.block
  const toggle = (e: Entity) => {
    if (!s.refs.includes(e.id)) return update({ refs: [...s.refs, e.id] })
    const changes = s.changes.filter((c) => c.actorId !== e.id && c.entityId !== e.id)
    if (
      changes.length !== s.changes.length &&
      !confirm('이 재료의 상태 변화도 함께 삭제됩니다. 연결을 해제할까요?')
    )
      return
    update({ refs: s.refs.filter((id) => e.id !== id), pov: s.pov === e.id ? undefined : s.pov, changes })
  }
  return (
    <aside
      className="side inspector"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('application/x-material')) e.preventDefault()
      }}
      onDrop={(e) => {
        const id = e.dataTransfer.getData('application/x-material')
        if (entity(id) && !s.refs.includes(id)) {
          e.preventDefault()
          toggle(entity(id))
        }
      }}
    >
      <header className="side-header">
        <h2>씬 상세</h2>
        <button title="상세 접기" className="icon-btn" onClick={close}>
          <PanelRightClose />
        </button>
      </header>
      <div className="detail-scroll">
        <div className="detail-top">
          <div className="scene-meta">
            <b>SCENE {String(number).padStart(2, '0')}</b>
            <label className={'state state-' + statuses.indexOf(s.status)}>
              <i className={'dot status-' + statuses.indexOf(s.status)} />
              {s.status}
              <ChevronDown size={13} />
              <select
                aria-label="씬 상태"
                value={s.status}
                onChange={(e) => update({ status: e.target.value as Scene['status'] })}
              >
                {statuses.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          </div>
          <button className="detail-name" title="씬 편집" onClick={edit}>
            {s.title || '제목 없는 씬'}
            <SquarePen size={15} />
          </button>
          <button className="detail-summary" title="요약 편집" onClick={edit}>
            {s.summary || '씬 요약을 입력하세요.'}
          </button>
        </div>
        <section>
          <div className="detail-heading">
            <Link2 />
            <h3>연결된 재료</h3>
            <button className="icon-btn" title="재료 연결" onClick={() => showLink(true)}>
              <Plus />
            </button>
          </div>
          {kindKeys.map((kind) => {
            const entries = linked.filter((e) => e.kind === kind)
            if (!entries.length) return null
            return (
              <div key={kind} className="link-row">
                <span>{kinds[kind]}</span>
                <div>
                  {entries.map((e) => {
                    const Icon = symbols[kind]
                    return (
                      <button
                        key={e.id}
                        title={e.name + ' 정보'}
                        className={'tag ' + kind}
                        onClick={() => inspectEntity(e)}
                      >
                        {kind === 'character' || kind === 'item' ? (
                          <Avatar entity={e} size={19} />
                        ) : (
                          <Icon size={13} />
                        )}
                        {e.name}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
          {!linked.length && (
            <button className="detail-note" onClick={() => showLink(true)}>
              재료를 끌어오거나 선택하세요.
            </button>
          )}
        </section>
        <BlockList project={p} scene={s} update={update} />
        <section>
          <div className="detail-heading">
            <Activity />
            <h3>씬 상태 변화</h3>
            <button className="icon-btn" title="상태 변화 추가" onClick={() => showChange('new')}>
              <Plus />
            </button>
          </div>
          {events.map(({ change: c, block, position }) => (
            <button key={position + ':' + c.id} className="change-row" onClick={() => showChange(c)}>
              {c.action === 'plant' ? <Sprout className="item" /> : <ArrowUpRight className="place" />}
              {c.actorId && (
                <>
                  {entity(c.actorId).name}
                  <ArrowRight />
                </>
              )}
              {entity(c.entityId).name}
              <b>{actions[c.action]}</b>
              {block && (
                <small title={block.kind === 'beat' ? block.text : undefined}>
                  {blockLabel(block, position - 1)}
                </small>
              )}
            </button>
          ))}
          {!events.length && (
            <button className="detail-note" onClick={() => showChange('new')}>
              변화 기록 추가
            </button>
          )}
        </section>
        <section className="pov">
          시점 인물
          <select
            value={s.pov || ''}
            aria-label="시점 인물"
            onChange={(e) =>
              update({
                pov: e.target.value || undefined,
                refs: [...new Set([...s.refs, e.target.value].filter(Boolean))],
              })
            }
          >
            <option value="">지정 안 함</option>
            {p.entities
              .filter((e) => e.kind === 'character')
              .map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
          </select>
        </section>
      </div>
      <footer>
        <button className="btn" onClick={writing ? edit : write}>
          <PenLine />
          {writing ? '씬 정보 편집' : '이 씬 집필하기'}
        </button>
      </footer>
      {change && (
        <ChangeDialog
          project={p}
          scope={owner?.kind}
          scene={owner ? { refs: owner.refs ?? [], changes: owner.changes ?? [], pov: s.pov } : s}
          change={change === 'new' ? undefined : change}
          update={
            owner
              ? (patch) =>
                  update(
                    updateBlock(s, owner.id, {
                      changes: patch.changes ?? owner.changes,
                      refs: patch.refs ?? owner.refs,
                    }),
                  )
              : update
          }
          onClose={() => showChange(undefined)}
        />
      )}
      {link && (
        <Modal title="재료 연결" onClose={() => showLink(false)}>
          <div className="link-options">
            {p.entities.map((e) => (
              <button key={e.id} onClick={() => toggle(e)} aria-pressed={s.refs.includes(e.id)}>
                <Avatar entity={e} />
                {e.name}
                <small>
                  {s.blocks.some((b) => b.refs?.includes(e.id)) ? '블록에 연결됨' : kinds[e.kind]}
                </small>
                {s.refs.includes(e.id) ? <X size={15} /> : <Plus size={15} />}
              </button>
            ))}
          </div>
          {!p.entities.length && <p className="empty">재료 보드에서 재료를 먼저 만들어 주세요.</p>}
          <div className="actions">
            <button className="btn primary" onClick={() => showLink(false)}>
              완료
            </button>
          </div>
        </Modal>
      )}
    </aside>
  )
}
