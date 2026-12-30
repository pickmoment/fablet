import { allScenes, type Project, type Chapter, type Scene } from './model'

export function mapChapters(p: Project, fn: (c: Chapter) => Chapter): Project {
  return { ...p, acts: p.acts.map((a) => ({ ...a, chapters: a.chapters.map(fn) })) }
}
export function editScene(p: Project, id: string, changes: Partial<Scene>) {
  return mapChapters(p, (c) => ({
    ...c,
    scenes: c.scenes.map((s) => (s.id === id ? { ...s, ...changes } : s)),
  }))
}
export function placeScene(p: Project, scene: Scene, chapter: string, index = Infinity) {
  if (!p.acts.some((a) => a.chapters.some((c) => c.id === chapter))) return p
  return mapChapters(p, (c) => {
    const scenes = c.scenes.filter((s) => s.id !== scene.id)
    if (c.id === chapter) scenes.splice(index, 0, scene)
    return { ...c, scenes }
  })
}
export function deleteScene(p: Project, id: string) {
  return mapChapters(p, (c) => ({ ...c, scenes: c.scenes.filter((s) => s.id !== id) }))
}
export function removeEntity(p: Project, id: string) {
  const next = mapChapters(p, (c) => ({
    ...c,
    scenes: c.scenes.map((s) => ({
      ...s,
      refs: s.refs.filter((ref) => ref !== id),
      pov: s.pov === id ? undefined : s.pov,
      changes: s.changes.filter((v) => v.entityId !== id && v.actorId !== id),
      blocks: s.blocks.map((b) => ({
        ...b,
        refs: b.refs?.filter((ref) => ref !== id),
        changes: b.changes?.filter((v) => v.entityId !== id && v.actorId !== id),
      })),
    })),
  }))
  return { ...next, entities: p.entities.filter((e) => e.id !== id) }
}
export function linkEntity(p: Project, sceneId: string, id: string) {
  const s = allScenes(p).find((s) => s.id === sceneId)
  if (!s || !p.entities.some((e) => e.id === id) || s.refs.includes(id)) return p
  return editScene(p, sceneId, { refs: [...s.refs, id] })
}

export function moveSection(
  p: Project,
  target: { act: string; chapter?: string; position: number; title: string },
) {
  const { act, chapter, position, title } = target
  const parent = p.acts.find((a) => a.id === act)
  if (!parent) return p
  if (chapter === undefined) {
    const acts = p.acts.filter((a) => a !== parent)
    acts.splice(position, 0, { ...parent, title })
    return { ...p, acts }
  }
  const item = p.acts.flatMap((a) => a.chapters).find((c) => c.id === chapter)
  if (!item) return p
  return {
    ...p,
    acts: p.acts.map((a) => {
      const chapters = a.chapters.filter((c) => c !== item)
      if (a === parent) chapters.splice(position, 0, { ...item, title })
      return { ...a, chapters }
    }),
  }
}
