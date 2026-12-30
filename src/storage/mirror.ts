import type { Project } from '../domain/model'
import { parseProject } from './snapshot'

const filename = (id: string) => encodeURIComponent(id) + '.json'

async function directory(create = false) {
  const root = await navigator.storage.getDirectory()
  return root.getDirectoryHandle('fablet', { create })
}

export async function writeMirror(project: Project) {
  const folder = await directory(true)
  const file = await folder.getFileHandle(filename(project.id), { create: true })
  const stream = await file.createWritable()
  try {
    await stream.write(JSON.stringify(project))
    // The browser swaps in the new file only when close succeeds.
    await stream.close()
  } catch (error) {
    await stream.abort().catch(() => {})
    throw error
  }
}

export async function readMirror(id: string): Promise<Project | undefined> {
  const folder = await directory().catch(() => undefined)
  if (!folder) return
  const handle = await folder.getFileHandle(filename(id)).catch(() => undefined)
  if (!handle) return
  const file = await handle.getFile()
  if (!file.size) return
  const project = parseProject(JSON.parse(await file.text()))
  if (project.id !== id) throw new Error('복구 파일의 프로젝트 ID가 일치하지 않습니다.')
  return project
}

export async function deleteMirror(id: string) {
  const folder = await directory().catch(() => undefined)
  if (!folder) return
  try {
    await folder.removeEntry(filename(id))
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'NotFoundError')) throw error
  }
}
