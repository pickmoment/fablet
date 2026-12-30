import { useRef, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { count, type Project } from '../../domain/model'
import Modal from '../../ui/Modal'
import { compile, downloadManuscript, type Format } from './compile'
import './review.css'

interface Props {
  project: Project
  onClose: () => void
}

export function CompileDialog({ project, onClose }: Props) {
  const [format, setFormat] = useState<Format>('txt')
  const [headings, setHeadings] = useState(false)
  const [completedOnly, setCompletedOnly] = useState(false)
  const [copied, setCopied] = useState<'yes' | 'manual' | null>(null)
  const preview = useRef<HTMLTextAreaElement>(null)
  const { text, sceneCount } = compile(project, { format, headings, completedOnly })

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied('yes')
    } catch {
      preview.current?.focus()
      preview.current?.select()
      setCopied('manual')
    }
  }

  return (
    <Modal title="원고 컴파일" onClose={onClose}>
      <div className="review-panel">
        <div className="review-toggle" role="group" aria-label="출력 형식">
          {(['txt', 'md'] as const).map((value) => (
            <button
              key={value}
              aria-pressed={format === value}
              onClick={() => {
                setFormat(value)
                setCopied(null)
              }}
            >
              {value === 'txt' ? '일반 텍스트 (.txt)' : '마크다운 (.md)'}
            </button>
          ))}
        </div>
        <div className="review-options">
          <label>
            <input
              type="checkbox"
              checked={headings}
              onChange={(e) => {
                setHeadings(e.target.checked)
                setCopied(null)
              }}
            />
            막·챕터 제목 포함
          </label>
          <label>
            <input
              type="checkbox"
              checked={completedOnly}
              onChange={(e) => {
                setCompletedOnly(e.target.checked)
                setCopied(null)
              }}
            />
            완료한 씬만
          </label>
        </div>
        <div className="review-preview">
          <div>
            <strong>미리보기</strong>
            <span>
              씬 {sceneCount}개 · {count(text).toLocaleString()}자
            </span>
          </div>
          <textarea
            ref={preview}
            aria-label="컴파일 미리보기"
            readOnly
            value={text}
            placeholder={
              completedOnly
                ? '완료한 씬에 본문이 없습니다.'
                : '집필 화면에서 글을 쓰면 블록 순서대로 여기에 표시됩니다.'
            }
          />
        </div>
        {copied === 'manual' && <p role="status">선택된 원고를 직접 복사하세요.</p>}
        <div className="review-actions">
          <button className="btn" disabled={!text} onClick={copy} aria-live="polite">
            {copied === 'yes' ? (
              <>
                <Check size={16} />
                복사됨
              </>
            ) : (
              <>
                <Copy size={16} />
                복사
              </>
            )}
          </button>
          <button
            className="btn primary"
            disabled={!text}
            onClick={() => downloadManuscript(project.title, text, format)}
          >
            <Download size={16} /> 다운로드
          </button>
        </div>
      </div>
    </Modal>
  )
}
