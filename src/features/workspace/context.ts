import type { Project, Scene, UpdateScene } from '../../domain/model'

export interface WorkspaceProps {
  project: Project
  scene: Scene
  onSelect: (id: string) => void
  update: UpdateScene
  onWrite: (id: string) => void
}

export function sceneIndex(project: Project) {
  const entries = new Map<string, { position: number; number: string; chapter: string; act: string }>()
  for (const act of project.acts) {
    for (const chapter of act.chapters) {
      for (const scene of chapter.scenes) {
        const position = entries.size + 1
        entries.set(scene.id, {
          position,
          number: String(position).padStart(2, '0'),
          chapter: chapter.title,
          act: act.title,
        })
      }
    }
  }
  return entries
}
