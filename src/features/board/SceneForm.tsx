import { useState } from 'react'
import { Copy, Trash2 } from 'lucide-react'
import { type Scene, type Project, uid, statuses } from '../../domain/model'
import { placeScene, deleteScene } from '../../domain/structure'
import Modal from '../../ui/Modal'
import { ImageField } from '../../ui/shared'
export interface Edit {
  scene: Scene
  chapter: string
  create?: boolean
}
interface Props {
  project: Project
  edit: Edit
  close: () => void
  save: (p: Project, id?: string) => void
}
export default function SceneForm({ project, edit, close, save }: Props) {
  const [s, set] = useState(edit.scene)
  const [chapter, change] = useState(edit.chapter)
  const chapters = project.acts.flatMap((a) => a.chapters)
  const scenes = chapters.find((c) => c.id === chapter)!.scenes
  const [position, index] = useState(edit.create ? scenes.length : scenes.findIndex((o) => o.id === s.id))
  const copy = () => {
    const next = { ...s, id: uid(), title: (s.title || '제목 없는 씬') + ' 사본' }
    save(placeScene(project, next, chapter, position + 1), next.id)
  }
  return (
    <Modal title={edit.create ? '씬 추가' : '씬 편집'} onClose={close}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          save(placeScene(project, s, chapter, position), s.id)
        }}
      >
        <label>
          씬 제목
          <input
            data-focus
            value={s.title}
            placeholder="제목 없는 씬"
            onChange={(e) => set({ ...s, title: e.target.value })}
          />
        </label>
        <label>
          요약
          <textarea
            rows={3}
            value={s.summary}
            placeholder="씬에서 벌어지는 일"
            onChange={(e) => set({ ...s, summary: e.target.value })}
          />
        </label>
        <ImageField value={s.image} onChange={(image) => set((prev) => ({ ...prev, image }))} />
        <div className="form-row">
          <label>
            챕터
            <select
              value={chapter}
              onChange={(e) => {
                change(e.target.value)
                index(
                  chapters.find((c) => c.id === e.target.value)!.scenes.filter((o) => o.id !== s.id).length,
                )
              }}
            >
              {project.acts.map((a, i) => (
                <optgroup key={a.id} label={i + 1 + '막 ' + a.title}>
                  {a.chapters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label>
            순서
            <select value={position} onChange={(e) => index(+e.target.value)}>
              {Array.from({ length: scenes.filter((o) => o.id !== s.id).length + 1 }, (_, i) => (
                <option key={i} value={i}>
                  {i + 1}번째
                </option>
              ))}
            </select>
          </label>
          <label>
            상태
            <select
              value={s.status}
              onChange={(e) => set({ ...s, status: e.target.value as Scene['status'] })}
            >
              {statuses.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="actions">
          {!edit.create && (
            <>
              <button
                type="button"
                className="btn danger"
                onClick={() => {
                  if (confirm('본문을 포함해 이 씬을 삭제할까요?')) save(deleteScene(project, s.id))
                }}
              >
                <Trash2 />
                삭제
              </button>
              <button type="button" className="btn" onClick={copy}>
                <Copy />
                복제
              </button>
            </>
          )}
          <button className="btn primary">{edit.create ? '추가' : '저장'}</button>
        </div>
      </form>
    </Modal>
  )
}
