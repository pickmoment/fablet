import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { uid, kinds, type Kind, type Entity } from '../../domain/model'
import { ImageField, kindKeys } from '../../ui/shared'
import Modal from '../../ui/Modal'
import DefinitionFields from './DefinitionFields'
import './entity.css'

interface Props {
  value: Kind | Entity
  onSave: (e: Entity, link: boolean) => void
  onDelete: (e: Entity) => void
  onClose: () => void
  sceneName?: string
  linked: boolean
}
export default function EntityDialog({ value, onSave, onDelete, onClose, sceneName, linked }: Props) {
  const existing = typeof value === 'object'
  const [data, set] = useState<Entity>(() =>
    existing ? value : { id: uid(), kind: value, name: '', description: '' },
  )
  const [link, check] = useState(linked)
  const [drafts, setDrafts] = useState<Partial<Record<Kind, Record<string, string>>>>(() => ({
    [data.kind]: data.details ?? {},
  }))
  const answers = drafts[data.kind] ?? {}
  return (
    <Modal title={existing ? '재료 편집' : '재료 추가'} onClose={onClose}>
      <form
        className="form entity-editor"
        onSubmit={(e) => {
          e.preventDefault()
          const details = Object.fromEntries(Object.entries(answers).filter(([, answer]) => answer.trim()))
          if (data.name.trim())
            onSave(
              { ...data, name: data.name.trim(), details: Object.keys(details).length ? details : undefined },
              link,
            )
        }}
      >
        <div className="entity-basics">
          <label>
            분류
            <select
              disabled={existing}
              value={data.kind}
              onChange={(e) => set({ ...data, kind: e.target.value as Kind })}
            >
              {kindKeys.map((k) => (
                <option key={k} value={k}>
                  {kinds[k]}
                </option>
              ))}
            </select>
          </label>
          <label>
            이름
            <input
              data-focus
              required
              placeholder="재료 이름"
              value={data.name}
              onChange={(e) => set({ ...data, name: e.target.value })}
            />
          </label>
        </div>
        <label>
          설명
          <textarea
            rows={2}
            placeholder="간단한 소개나 자유 메모"
            value={data.description}
            onChange={(e) => set({ ...data, description: e.target.value })}
          />
        </label>
        <DefinitionFields
          kind={data.kind}
          answers={answers}
          onChange={(next) => setDrafts({ ...drafts, [data.kind]: next })}
        />
        <div className="entity-tools">
          <ImageField value={data.image} onChange={(image) => set((p) => ({ ...p, image }))} />
          {sceneName && !linked && (
            <label className="check">
              <input type="checkbox" checked={link} onChange={(e) => check(e.target.checked)} />‘{sceneName}’
              씬에 연결
            </label>
          )}
        </div>
        <div className="actions">
          {existing && (
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                if (confirm('이 재료와 연결된 시점 및 상태 변화 기록도 삭제합니다. 계속할까요?'))
                  onDelete(value)
              }}
            >
              <Trash2 />
              삭제
            </button>
          )}
          <button className="btn primary" disabled={!data.name.trim()}>
            저장
          </button>
        </div>
      </form>
    </Modal>
  )
}
