import type { Project } from '../../domain/model'
import { sceneBody } from '../../domain/beats'

export type Format = 'txt' | 'md'
interface CompileOptions {
  format?: Format
  headings?: boolean
  completedOnly?: boolean
}

/** sceneBody joins prose and beat passages in block order, excluding titles and annotations. */
export function compile(project: Project, options: CompileOptions = {}) {
  const { format = 'txt', headings = false, completedOnly = false } = options
  const parts: string[] = []
  let sceneCount = 0
  for (const act of project.acts) {
    let includeAct = headings
    for (const chapter of act.chapters) {
      let includeChapter = headings
      for (const scene of chapter.scenes) {
        if (completedOnly && scene.status !== '완료') continue
        const body = sceneBody(scene)
        if (!body) continue
        if (includeAct && act.title.trim()) {
          parts.push((format === 'md' ? '# ' : '') + act.title.trim())
        }
        if (includeChapter && chapter.title.trim()) {
          parts.push((format === 'md' ? '## ' : '') + chapter.title.trim())
        }
        includeAct = false
        includeChapter = false
        parts.push(body)
        sceneCount++
      }
    }
  }
  return { text: parts.join('\n\n'), sceneCount }
}

export function downloadManuscript(title: string, text: string, format: Format) {
  const type = format === 'md' ? 'text/markdown' : 'text/plain'
  const url = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = (title.trim().replace(/[\\/:*?"<>|]/g, '_') || '원고') + '.' + format
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
