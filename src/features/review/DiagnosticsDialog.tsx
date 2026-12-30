import { useState } from 'react'
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import { allScenes, type Project } from '../../domain/model'
import Modal from '../../ui/Modal'
import { diagnose } from './diagnose'
import './review.css'

interface Props {
  project: Project
  onClose: () => void
  onSelect: (sceneId: string) => void
  onIgnore: (issueId: string) => void
}

const labels = { error: '오류', warning: '주의', info: '참고' }
const icons = { error: CircleAlert, warning: TriangleAlert, info: Info }

export function DiagnosticsDialog({ project, onClose, onSelect, onIgnore }: Props) {
  const [hidden, setHidden] = useState(false)
  const titles = new Map(
    allScenes(project).map((scene, i) => [scene.id, `${i + 1}. ${scene.title || '제목 없는 씬'}`]),
  )
  const ignored = new Set(project.ignored)
  const issues = diagnose(project)
  const visible = issues.filter((issue) => ignored.has(issue.id) === hidden)
  const activeCount = issues.filter((issue) => !ignored.has(issue.id)).length
  return (
    <Modal title="서사 진단" onClose={onClose}>
      <div className="review-panel">
        <div className="review-toggle" role="group" aria-label="진단 보기">
          <button aria-pressed={!hidden} onClick={() => setHidden(false)}>
            검토할 항목 {activeCount}
          </button>
          <button aria-pressed={hidden} onClick={() => setHidden(true)}>
            무시한 항목 {issues.length - activeCount}
          </button>
        </div>
        <p>
          소유와 등장은 세계 시간순으로, 복선과 시점은 씬 배치 순서로 확인합니다. 씬 안에서는 블록 순서를
          따릅니다.
        </p>
        {!visible.length ? (
          <div className="review-empty" role="status">
            <CircleCheck size={30} />
            {hidden ? '무시한 항목이 없습니다.' : '검토할 항목이 없습니다.'}
          </div>
        ) : (
          <ul className="review-issues">
            {visible.map((issue) => {
              const Icon = icons[issue.level]
              return (
                <li key={issue.id}>
                  <button
                    className="review-jump"
                    onClick={() => {
                      onSelect(issue.sceneId)
                      onClose()
                    }}
                  >
                    <span className={`review-${issue.level}`}>
                      <Icon size={15} /> {labels[issue.level]}
                    </span>
                    <strong>{titles.get(issue.sceneId)}</strong>
                    <span>{issue.message}</span>
                  </button>
                  <button className="review-ignore" onClick={() => onIgnore(issue.id)}>
                    {hidden ? '복원' : '무시'}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Modal>
  )
}
