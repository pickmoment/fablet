import type { Project } from '../domain/model'
import { deleteMirror, readMirror, writeMirror } from './mirror'
import { parseProject } from './snapshot'

interface ProjectInfo {
  id: string
  title: string
  updated: number
}

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('fablet', 1)
    request.onupgradeneeded = () => {
      const db = request.result
      db.createObjectStore('projects', { keyPath: 'id' })
      // Keep the switcher independent of manuscript and embedded artwork size.
      db.createObjectStore('catalog', { keyPath: 'id' })
    }
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
  })
}

async function transact<T>(
  mode: IDBTransactionMode,
  run: (projects: IDBObjectStore, catalog: IDBObjectStore) => IDBRequest<T>,
) {
  const db = await openDatabase()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(['projects', 'catalog'], mode)
      tx.onabort = () => reject(tx.error ?? new Error('저장소 작업이 취소되었습니다.'))
      try {
        const request = run(tx.objectStore('projects'), tx.objectStore('catalog'))
        tx.oncomplete = () => resolve(request.result)
      } catch (error) {
        tx.abort()
        reject(error)
      }
    })
  } finally {
    db.close()
  }
}

export async function listProjects(): Promise<ProjectInfo[]> {
  const items: ProjectInfo[] = await transact('readonly', (_, catalog) => catalog.getAll())
  return items.sort((a, b) => b.updated - a.updated)
}

function putProject(project: Project) {
  return transact('readwrite', (projects, catalog) => {
    catalog.put({ id: project.id, title: project.title, updated: Date.now() })
    return projects.put(project)
  })
}

export async function saveProject(project: Project): Promise<void> {
  await putProject(project)
  // IndexedDB is authoritative. Private browsing and some devices block OPFS.
  await writeMirror(project).catch(() => {})
}

export async function loadProject(id: string): Promise<Project | undefined> {
  let failure: unknown
  let project: Project | undefined
  let migrated = false
  try {
    // Upgrade a v1 document in the same transaction that read it. Another tab
    // cannot race the new block IDs, and the catalog's edit date stays intact.
    await transact('readwrite', (projects) => {
      const request = projects.get(id)
      request.onsuccess = () => {
        const value = request.result
        if (value === undefined) return
        try {
          const parsed = parseProject(value)
          if (parsed.id !== id) throw new Error('프로젝트 ID가 일치하지 않습니다.')
          project = parsed
          if (value.version === 1) {
            projects.put(project)
            migrated = true
          }
        } catch (error) {
          failure = error
        }
      }
      return request
    })
    if (migrated && project) await writeMirror(project).catch(() => {})
  } catch (error) {
    failure = error
  }
  // Prefer a valid in-memory migration to an older backup even when a full
  // disk prevented the upgrade commit. The original v1 remains intact.
  if (project) return project
  const copy = await readMirror(id)
  if (copy) {
    await saveProject(copy).catch(() => {})
    return copy
  }
  if (failure) throw failure
  return undefined
}

export async function deleteProject(id: string): Promise<void> {
  // Remove the recovery copy first so a failed delete cannot revive the project.
  await deleteMirror(id)
  await transact('readwrite', (projects, catalog) => {
    catalog.delete(id)
    return projects.delete(id)
  })
}
