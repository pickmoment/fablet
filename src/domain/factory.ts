import { uid, type Scene, type Project, type Chapter } from './model'
import { createProse } from './beats'

export function newScene(title = ''): Scene {
  return { id: uid(), title, summary: '', blocks: [createProse()], changes: [], refs: [], status: '구상 중' }
}
export const newChapter = (title: string): Chapter => ({ id: uid(), title, scenes: [] })
export function newProject(title: string): Project {
  return {
    id: uid(),
    title,
    version: 2,
    ignored: [],
    entities: [],
    acts: [
      {
        id: uid(),
        title: '첫 번째 막',
        chapters: [{ ...newChapter('시작'), scenes: [newScene('첫 번째 씬')] }],
      },
    ],
  }
}
