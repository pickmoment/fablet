import type { Entity, Scene } from '../../domain/model'
import { sceneRefs } from '../../domain/beats'
import { templates } from './templates'

export function searchEntities(entities: Entity[], query: string) {
  const text = query.toLowerCase().trim()
  if (!text) return entities
  return entities.filter((e) =>
    [e.name, e.description, ...Object.values(e.details ?? {})].some((v) => v.toLowerCase().includes(text)),
  )
}

export function answersFor(entity: Entity) {
  const entries: { label: string; value: string }[] = []
  for (const [key, label] of templates[entity.kind]) {
    const value = entity.details?.[key]?.trim()
    if (value) entries.push({ label, value })
  }
  return entries
}

export type Usage = { scene: Scene; number: number }
export function sceneUsage(scenes: Scene[]) {
  const map = new Map<string, Usage[]>()
  scenes.forEach((scene, i) => {
    for (const ref of sceneRefs(scene)) {
      const list = map.get(ref) ?? []
      list.push({ scene, number: i + 1 })
      map.set(ref, list)
    }
  })
  return map
}
