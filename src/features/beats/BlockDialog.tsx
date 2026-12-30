import { useState } from 'react'
import { Plus, Trash2, Check, Activity, Link2 } from 'lucide-react'
import {
  actions,
  beatTypes,
  count,
  type StoryBlock,
  type Change,
  type Project,
  type Scene,
} from '../../domain/model'
import { Avatar } from '../../ui/shared'
import Modal from '../../ui/Modal'
import ChangeDialog from '../inspector/ChangeDialog'

interface Props {
  scene: Scene
  project: Project
  initial: StoryBlock
  converting?: boolean
  save: (block: StoryBlock) => void
  remove?: () => void
  close: () => void
}

export default function BlockDialog({ scene, project, initial, converting, save, remove, close }: Props) {
  const [draft, set] = useState(initial)
  const prose = draft.kind === 'prose'
  const label = prose ? '일반 본문' : '비트'
  const [editing, edit] = useState<Change | 'new'>()
  const { refs = [], changes = [], body = '' } = draft
  const name = (id: string) => project.entities.find((e) => e.id === id)?.name
  function toggle(id: string) {
    if (!refs.includes(id)) return set({ ...draft, refs: [...refs, id] })
    const kept = changes.filter((c) => c.entityId !== id && c.actorId !== id)
    if (kept.length !== changes.length && !confirm('이 블록에서 해당 재료를 사용한 상태 변화도 삭제할까요?'))
      return
    set({ ...draft, refs: refs.filter((ref) => id !== ref), changes: kept })
  }
  return (
    <>
      <Modal title={converting ? '비트로 전환' : label + (remove ? ' 편집' : ' 추가')} onClose={close}>
        <form
          className="form beat-form"
          onSubmit={(e) => {
            e.preventDefault()
            if (prose || draft.text.trim()) save(prose ? draft : { ...draft, text: draft.text.trim() })
          }}
        >
          {!prose && !remove && (
            <p className="beat-tip">따로 추적할 순간에 제목과 유형을 붙이세요. 원고에는 본문만 들어갑니다.</p>
          )}
          {!prose && (
            <div className="beat-basics">
              <label>
                유형
                <select
                  value={draft.type ?? '기타'}
                  onChange={(e) => set({ ...draft, type: e.target.value as StoryBlock['type'] })}
                >
                  {beatTypes.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                비트 제목
                <input
                  required
                  data-focus
                  value={draft.text}
                  placeholder="무엇이 달라지나요?"
                  onChange={(e) => set({ ...draft, text: e.target.value })}
                />
              </label>
            </div>
          )}
          <label>
            {prose ? label : '비트 본문'} · {count(body).toLocaleString()}자
            <textarea
              rows={4}
              aria-label={prose ? label : '비트 본문'}
              value={body}
              placeholder="원고에 들어갈 문장만 작성하세요. 집필 화면에서도 이어 쓸 수 있어요."
              onChange={(e) => set({ ...draft, body: e.target.value })}
            />
          </label>
          <div>
            <h3>
              <Link2 size={16} />
              연결할 재료 <small>{refs.length}개</small>
            </h3>
            <div className="beat-materials">
              {project.entities.map((e) => (
                <button
                  type="button"
                  key={e.id}
                  aria-pressed={refs.includes(e.id)}
                  onClick={() => toggle(e.id)}
                >
                  <Avatar entity={e} size={20} />
                  {e.name}
                  {refs.includes(e.id) && <Check size={13} />}
                </button>
              ))}
              {!project.entities.length && <p>재료 보드에서 재료를 추가한 뒤 연결할 수 있습니다.</p>}
            </div>
          </div>
          <div>
            <h3>
              <Activity size={16} />
              {label} 상태 변화
              <button
                type="button"
                className="icon-btn"
                title={label + ' 상태 변화 추가'}
                onClick={() => edit('new')}
              >
                <Plus />
              </button>
            </h3>
            {changes.map((change, i) => (
              <button key={change.id} type="button" className="change-row" onClick={() => edit(change)}>
                <small>{i + 1}</small>
                {change.actorId && name(change.actorId) + ' → '}
                {name(change.entityId)} <b>{actions[change.action]}</b>
              </button>
            ))}
            {!changes.length && (
              <button className="detail-note" type="button" onClick={() => edit('new')}>
                획득, 분실, 등장, 복선 등 기록하기
              </button>
            )}
          </div>
          <div className="actions">
            {remove && (
              <button
                type="button"
                className="btn danger"
                onClick={() => {
                  if (confirm('이 블록의 본문과 연결 정보, 상태 변화를 함께 삭제할까요?')) remove()
                }}
              >
                <Trash2 />
                삭제
              </button>
            )}
            <button type="button" className="btn" onClick={close}>
              취소
            </button>
            <button type="submit" className="btn primary" disabled={!prose && !draft.text.trim()}>
              저장
            </button>
          </div>
        </form>
      </Modal>
      {editing && (
        <ChangeDialog
          scope={draft.kind}
          project={project}
          scene={{ refs, changes, pov: scene.pov }}
          change={editing === 'new' ? undefined : editing}
          onClose={() => edit(undefined)}
          update={(patch) => set({ ...draft, changes: patch.changes ?? changes, refs: patch.refs ?? refs })}
        />
      )}
    </>
  )
}
