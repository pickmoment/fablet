import { useState, type CSSProperties, type FormEvent } from 'react'
import { Trash2 } from 'lucide-react'
import {
  actions,
  kinds,
  uid,
  type Change,
  type Project,
  type Scene,
  type UpdateScene,
} from '../../domain/model'
import Modal from '../../ui/Modal'

interface Props {
  project: Project
  scene: Pick<Scene, 'refs' | 'changes' | 'pov'>
  scope?: 'prose' | 'beat'
  change?: Change
  update: UpdateScene
  onClose: () => void
}

const labelStyle: CSSProperties = { display: 'grid', gap: 8, fontSize: 13, fontWeight: 600 }
const selectStyle: CSSProperties = {
  padding: '0 12px',
  height: 40,
  minWidth: 0,
  width: '100%',
  fontSize: 14,
  fontWeight: 400,
  borderRadius: 8,
  color: 'var(--text)',
  backgroundColor: 'var(--bg)',
  border: '1px solid var(--line)',
}

export default function ChangeDialog({ project, scene, change, update, onClose, scope }: Props) {
  const location = scope === 'beat' ? '비트' : scope === 'prose' ? '본문' : '씬'
  const linked = new Set(scene.refs)
  const entities = [...project.entities].sort((a, b) => Number(linked.has(b.id)) - Number(linked.has(a.id)))
  const characters = entities.filter((e) => e.kind === 'character')
  const items = entities.filter((e) => e.kind === 'item')
  const [action, setAction] = useState<Change['action']>(
    change?.action ?? (items.length ? 'get' : characters.length ? 'enter' : 'plant'),
  )
  const [target, setTarget] = useState(change?.entityId)
  const [position, setPosition] = useState(change ? scene.changes.indexOf(change) : scene.changes.length)
  const [actor, setActor] = useState(change ? (change.actorId ?? '') : (scene.pov ?? ''))
  const ownership = action === 'get' || action === 'lose' || action === 'use'
  const presence = action === 'enter' || action === 'exit'
  const eligible = ownership
    ? items
    : presence
      ? entities.filter((e) => e.kind === 'character' || e.kind === 'item')
      : entities
  const entityId = eligible.find((e) => e.id === target)?.id ?? eligible[0]?.id
  const actorId = ownership && actor ? actor : undefined
  const category = ownership ? '사물' : presence ? '인물 또는 사물' : '재료'
  const willLink = (entityId && !linked.has(entityId)) || (actorId && !linked.has(actorId))

  function save(event: FormEvent) {
    event.preventDefault()
    if (!entityId) return
    const next: Change = { id: change?.id ?? uid(), action, entityId, actorId }
    const refs = new Set(scene.refs)
    refs.add(entityId)
    if (actorId) refs.add(actorId)
    const changes = scene.changes.filter((c) => c !== change)
    changes.splice(position, 0, next)
    update({ changes, refs: [...refs] })
    onClose()
  }

  return (
    <Modal title={change ? '상태 변화 편집' : '상태 변화 추가'} onClose={onClose}>
      <form onSubmit={save} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 18 }}>
        <label style={labelStyle}>
          변화 유형
          <select
            data-focus
            style={selectStyle}
            value={action}
            onChange={(e) => setAction(e.target.value as Change['action'])}
          >
            {Object.entries(actions).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label style={labelStyle}>
          {category}
          <select
            style={selectStyle}
            disabled={!eligible.length}
            required
            value={entityId ?? ''}
            onChange={(e) => setTarget(e.target.value)}
          >
            {!eligible.length && <option value="">선택할 대상이 없습니다</option>}
            {eligible.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
                {!ownership && ` · ${kinds[e.kind]}`}
                {linked.has(e.id) && ' · 연결됨'}
              </option>
            ))}
          </select>
        </label>
        {ownership && (
          <label style={labelStyle}>
            행동 인물 (선택)
            <select style={selectStyle} value={actor} onChange={(e) => setActor(e.target.value)}>
              <option value="">지정 안 함</option>
              {characters.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                  {linked.has(e.id) && ' · 연결됨'}
                </option>
              ))}
            </select>
          </label>
        )}
        {scene.changes.length > Number(!!change) && (
          <label style={labelStyle}>
            {location} 안의 순서
            <select style={selectStyle} value={position} onChange={(e) => setPosition(+e.target.value)}>
              {Array.from({ length: scene.changes.length + Number(!change) }, (_, i) => (
                <option key={i} value={i}>
                  {i + 1}번째
                </option>
              ))}
            </select>
          </label>
        )}
        {(!entityId || willLink) && (
          <p role="status" style={{ margin: 0, color: 'var(--muted)', fontSize: 13, lineHeight: 1.6 }}>
            {!entityId
              ? `재료 보드에서 ${category} 카드를 먼저 만드세요.`
              : `선택한 재료가 이 ${location}에 함께 연결됩니다.`}
          </p>
        )}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          {change && (
            <button
              type="button"
              className="btn danger"
              style={{ marginRight: 'auto' }}
              onClick={() => {
                update({ changes: scene.changes.filter((c) => c.id !== change.id) })
                onClose()
              }}
            >
              <Trash2 size={15} /> 삭제
            </button>
          )}
          <button type="button" className="btn" onClick={onClose}>
            취소
          </button>
          <button type="submit" className="btn primary" disabled={!entityId}>
            {change ? '저장' : '추가'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
