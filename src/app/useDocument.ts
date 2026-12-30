import { useState, useEffect, useRef } from 'react'
import { type Project } from '../domain/model'
import { saveProject, loadProject, listProjects } from '../storage'
import { sampleProject } from '../domain/sample'

export async function openLast() {
  const previous = localStorage.getItem('fablet-current')
  const project = previous && (await loadProject(previous))
  if (project) return project
  const [latest] = await listProjects()
  if (latest) {
    const saved = await loadProject(latest.id)
    if (saved) return saved
  }
  const starter = sampleProject()
  await saveProject(starter)
  return starter
}

export function useDocument(initial: Project) {
  const [project, set] = useState(initial)
  const past = useRef<Project[]>([]),
    future = useRef<Project[]>([])
  const last = useRef({ key: '', time: 0 })
  const saved = useRef(initial)
  const pending = useRef(Promise.resolve())
  const [state, status] = useState<'저장됨' | '저장 중' | '저장 실패'>('저장됨')

  function commit(next: Project, key = '') {
    if (next === project) return
    if (!key || key !== last.current.key || Date.now() - last.current.time > 750) {
      past.current = [...past.current.slice(-69), project]
    }
    last.current = { key, time: Date.now() }
    future.current = []
    set(next)
  }
  function navigate(undo: boolean) {
    const [from, to] = undo ? [past, future] : [future, past]
    const next = from.current.pop()
    if (next) {
      to.current.push(project)
      last.current.key = ''
      set(next)
    }
  }
  useEffect(() => {
    localStorage.setItem('fablet-current', project.id)
    document.title = project.title + ' · Fablet'
  }, [project.id, project.title])

  // Serialize commits to keep an older OPFS copy from overtaking the newest draft.
  const latest = useRef(project)
  useEffect(() => {
    latest.current = project
    if (
      project === initial &&
      saved.current === initial &&
      past.current.length === 0 &&
      future.current.length === 0
    )
      return
    status('저장 중')
    let queued = false
    const flush = () => {
      if (queued) return
      queued = true
      pending.current = pending.current
        .then(() => saveProject(project))
        .then(() => {
          saved.current = project
          if (latest.current === project) status('저장됨')
        })
        .catch(() => {
          if (latest.current === project) status('저장 실패')
        })
    }
    const timer = setTimeout(flush, 160)
    const hide = () => {
      if (document.hidden) flush()
    }
    const protect = (e: BeforeUnloadEvent) => {
      if (saved.current !== project) {
        flush()
        e.preventDefault()
        e.returnValue = true
      }
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('beforeunload', protect)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('beforeunload', protect)
    }
  }, [project, initial])
  return {
    project,
    commit,
    state,
    navigate,
    canUndo: !!past.current.length,
    canRedo: !!future.current.length,
  }
}
