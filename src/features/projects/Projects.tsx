import { useEffect, useRef, useState } from 'react'
import { BookOpen, Check, ChevronRight, Download, FilePlus2, Pencil, Trash2, Upload } from 'lucide-react'
import { newProject } from '../../domain/factory'
import type { Project } from '../../domain/model'
import {
  deleteProject,
  exportProject,
  importProject,
  listProjects,
  loadProject,
  saveProject,
} from '../../storage'
import Modal from '../../ui/Modal'
import './projects.css'

interface Props {
  project: Project
  onSwitch: (project: Project) => void
  onRename: (title: string) => void
  onClose: () => void
}

const date = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })

function message(error: unknown) {
  if (error instanceof DOMException) {
    return error.name === 'QuotaExceededError'
      ? '기기의 저장 공간이 부족합니다. 여유 공간을 확보한 뒤 다시 시도해 주세요.'
      : '브라우저의 파일 및 사이트 저장소 접근 권한을 확인해 주세요.'
  }
  return error instanceof Error ? error.message : '작품을 처리하지 못했습니다.'
}

export default function Projects({ project, onSwitch, onRename, onClose }: Props) {
  const [items, setItems] = useState<Awaited<ReturnType<typeof listProjects>>>([])
  const [edit, setEdit] = useState<'rename' | 'create' | null>(null)
  const [title, setTitle] = useState('')
  const [removing, setRemoving] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const active = useRef(false)

  useEffect(() => {
    active.current = true
    let cancelled = false
    listProjects().then(
      (rows) => {
        if (!cancelled) setItems(rows.filter((row) => row.id !== project.id))
      },
      (reason) => {
        if (!cancelled) setError(message(reason))
      },
    )
    return () => {
      active.current = false
      cancelled = true
    }
  }, [project.id])

  async function run(action: () => Promise<void>) {
    setError('')
    setBusy(true)
    try {
      await action()
    } catch (reason) {
      setError(message(reason))
    } finally {
      setBusy(false)
    }
  }

  async function create(value: Project) {
    await saveProject(value)
    if (active.current) await onSwitch(value)
  }

  function start(mode: 'rename' | 'create') {
    setError('')
    setRemoving(undefined)
    setTitle(mode === 'rename' ? project.title : '')
    setEdit(mode)
  }

  return (
    <Modal title="작품 관리" onClose={onClose}>
      <div className="projects" aria-busy={busy}>
        <div className="projects-current">
          <BookOpen size={19} />
          <div>
            <small>현재 작품</small>
            <strong>{project.title || '제목 없음'}</strong>
          </div>
          <button
            className="icon-btn"
            title="작품 제목 변경"
            aria-label="작품 제목 변경"
            disabled={busy || !!edit}
            onClick={() => start('rename')}
          >
            <Pencil size={16} />
          </button>
          <button
            className="btn"
            disabled={busy || !!edit}
            onClick={() => run(async () => exportProject(project))}
          >
            <Download size={15} /> JSON 백업
          </button>
        </div>
        {edit ? (
          <form
            className="projects-form"
            onSubmit={(event) => {
              event.preventDefault()
              const name = title.trim()
              if (busy || !name) return
              if (edit === 'create') void run(() => create(newProject(name)))
              else {
                onRename(name)
                setEdit(null)
              }
            }}
          >
            <label htmlFor="project-title">{edit === 'rename' ? '작품 제목 변경' : '새 작품 제목'}</label>
            <input
              id="project-title"
              autoFocus
              value={title}
              placeholder="제목을 입력하세요"
              onFocus={(e) => e.target.select()}
              onChange={(e) => setTitle(e.target.value)}
              disabled={busy}
            />
            <button
              className="btn"
              type="button"
              disabled={busy}
              onClick={() => {
                setEdit(null)
                setError('')
              }}
            >
              취소
            </button>
            <button className="btn primary" type="submit" disabled={busy || !title.trim()}>
              <Check size={15} /> {edit === 'rename' ? '저장' : '만들기'}
            </button>
          </form>
        ) : (
          <div className="projects-actions">
            <button className="btn primary" disabled={busy} onClick={() => start('create')}>
              <FilePlus2 size={16} /> 새 작품
            </button>
            <button className="btn" disabled={busy} onClick={() => fileInput.current?.click()}>
              <Upload size={16} /> JSON 가져오기
            </button>
            <input
              hidden
              ref={fileInput}
              type="file"
              accept=".json,application/json"
              aria-label="작품 JSON 파일"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) void run(async () => create(await importProject(file)))
              }}
            />
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        {busy && <p role="status">처리 중…</p>}
        {items.length > 0 && (
          <section>
            <h3>
              다른 작품 <span>{items.length}</span>
            </h3>
            <ul>
              {items.map((item) => (
                <li key={item.id}>
                  {removing === item.id ? (
                    <>
                      <div>
                        <strong>{item.title || '제목 없음'}</strong>
                        <small>이 작품을 삭제하면 되돌릴 수 없습니다.</small>
                      </div>
                      <button className="btn" disabled={busy} onClick={() => setRemoving(undefined)}>
                        취소
                      </button>
                      <button
                        className="btn projects-delete"
                        disabled={busy}
                        onClick={() =>
                          run(async () => {
                            await deleteProject(item.id)
                            setItems((rows) => rows.filter((row) => row.id !== item.id))
                            setRemoving(undefined)
                          })
                        }
                      >
                        삭제
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="projects-open"
                        disabled={busy || !!edit}
                        onClick={() =>
                          run(async () => {
                            const value = await loadProject(item.id)
                            if (!value)
                              throw new Error('작품을 찾지 못했습니다. 작품 관리를 다시 열어 주세요.')
                            if (active.current) await onSwitch(value)
                          })
                        }
                      >
                        <span>
                          <strong>{item.title || '제목 없음'}</strong>
                          <small>{date.format(item.updated)} 수정</small>
                        </span>
                        <span>
                          열기 <ChevronRight size={14} />
                        </span>
                      </button>
                      <button
                        className="icon-btn projects-trash"
                        title="작품 삭제"
                        aria-label={item.title + ' 삭제'}
                        disabled={busy || !!edit}
                        onClick={() => setRemoving(item.id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
        <p>
          작품은 현재 브라우저에 저장됩니다. 다른 기기로 옮기거나 브라우저 데이터를 지우기 전에 JSON으로
          백업하세요.
        </p>
      </div>
    </Modal>
  )
}
