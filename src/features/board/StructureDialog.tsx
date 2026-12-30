import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import Modal from '../../ui/Modal'
import type { Project, Act, Chapter } from '../../domain/model'
import { moveSection } from '../../domain/structure'

export interface SectionEdit {
  act: Act
  chapter?: Chapter
}
interface Props {
  target: SectionEdit
  project: Project
  close: () => void
  save: (p: Project) => void
}
export default function StructureDialog({ target: { act, chapter }, project, close, save }: Props) {
  const [title, setTitle] = useState((chapter ?? act).title)
  const [parent, setParent] = useState(act.id)
  const [position, move] = useState(chapter ? act.chapters.indexOf(chapter) : project.acts.indexOf(act))
  const group = project.acts.find((a) => a.id === parent)!
  const size = chapter ? group.chapters.length + Number(group !== act) : project.acts.length
  const empty = chapter ? !chapter.scenes.length : !act.chapters.length
  const label = chapter ? '챕터' : '막'
  return (
    <Modal title={label + ' 편집'} onClose={close}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          if (title.trim())
            save(moveSection(project, { act: parent, chapter: chapter?.id, title: title.trim(), position }))
        }}
      >
        <label>
          제목
          <input data-focus required value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <div className="form-row">
          {chapter && (
            <label>
              소속 막
              <select
                value={parent}
                onChange={(e) => {
                  const id = e.target.value
                  setParent(id)
                  move(
                    id === act.id
                      ? act.chapters.indexOf(chapter)
                      : project.acts.find((a) => a.id === id)!.chapters.length,
                  )
                }}
              >
                {project.acts.map((a, i) => (
                  <option key={a.id} value={a.id}>
                    {i + 1}막 · {a.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            순서
            <select value={position} onChange={(e) => move(+e.target.value)}>
              {Array.from({ length: size }, (_, i) => (
                <option key={i} value={i}>
                  {i + 1}번째
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="actions">
          {empty ? (
            <button
              className="btn danger"
              type="button"
              onClick={() =>
                save({
                  ...project,
                  acts: chapter
                    ? project.acts.map((a) => ({ ...a, chapters: a.chapters.filter((c) => c !== chapter) }))
                    : project.acts.filter((a) => a !== act),
                })
              }
            >
              <Trash2 />
              삭제
            </button>
          ) : (
            <small>비어 있는 {label}만 삭제할 수 있습니다.</small>
          )}
          <button className="btn primary" disabled={!title.trim()}>
            저장
          </button>
        </div>
      </form>
    </Modal>
  )
}
