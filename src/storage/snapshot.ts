import { z } from 'zod'
import { createProse } from '../domain/beats'
import {
  actions,
  allScenes,
  beatTypes,
  kinds,
  noteColors,
  statuses,
  uid,
  type Project,
} from '../domain/model'

const id = z.string().min(1)
const image = z
  .string()
  .regex(
    /^(?:art\/(?:[\w-]+\/)*[\w.-]+\.(?:webp|png|svg|jpe?g|avif)|data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/]+={0,2})$/i,
  )
  .optional()

const entity = z.object({
  id,
  kind: z.enum(Object.keys(kinds) as (keyof typeof kinds)[]),
  name: z.string(),
  description: z.string(),
  details: z.record(z.string(), z.string()).optional(),
  image,
})
const change = z.object({
  id,
  action: z.enum(Object.keys(actions) as (keyof typeof actions)[]),
  entityId: id,
  actorId: id.optional(),
})
const block = z.object({
  id,
  kind: z.enum(['prose', 'beat']),
  text: z.string(),
  done: z.boolean(),
  type: z.enum(beatTypes).optional(),
  body: z.string(),
  refs: z.array(id).optional(),
  changes: z.array(change).optional(),
})
const scene = z.object({
  id,
  title: z.string(),
  summary: z.string(),
  blocks: z.array(block).min(1),
  image,
  status: z.enum(statuses),
  refs: z.array(id),
  pov: id.optional(),
  time: z.number().optional(),
  changes: z.array(change),
})

// Version 1 compiled free prose before beat passages. Keep this exact order and
// all beat IDs, including checklist-only beats from the first snapshot format.
const legacyBeat = block.omit({ kind: true }).partial({ body: true })
const legacyScene = scene
  .omit({ blocks: true })
  .extend({ body: z.string(), beats: z.array(legacyBeat) })
  .transform(({ body, beats, ...rest }) => ({
    ...rest,
    blocks: [
      ...(body.length || !beats.length ? [createProse(body)] : []),
      ...beats.map((beat) => ({ ...beat, kind: 'beat' as const, body: beat.body ?? '' })),
    ],
  }))
  .pipe(scene)

function actsWith<T extends z.ZodType>(sceneSchema: T) {
  const chapter = z.object({ id, title: z.string(), scenes: z.array(sceneSchema) })
  return z.array(z.object({ id, title: z.string(), chapters: z.array(chapter) }))
}

const snapshot = z.object({
  version: z.literal(2),
  id,
  title: z.string(),
  entities: z.array(entity),
  acts: actsWith(scene),
  ignored: z.array(id),
  notes: z
    .array(
      z.object({
        id,
        text: z.string(),
        color: z.enum(noteColors),
        x: z.int().nonnegative(),
        y: z.int().nonnegative(),
      }),
    )
    .optional(),
})
const supportedSnapshots = z.discriminatedUnion('version', [
  snapshot,
  snapshot.extend({ version: z.literal(1), acts: actsWith(legacyScene) }),
])

function unique(nodes: { id: string }[]) {
  return nodes.length === new Set(nodes.map((node) => node.id)).size
}

function validLinks(project: Project) {
  const entities = new Map(project.entities.map((e) => [e.id, e.kind]))
  const character = (value?: string) => !value || entities.get(value) === 'character'
  const scenes = allScenes(project)
  return (
    unique(project.notes ?? []) &&
    unique(project.entities) &&
    unique(project.acts) &&
    unique(project.acts.flatMap((a) => a.chapters)) &&
    unique(scenes) &&
    scenes.every(
      (s) =>
        unique(s.blocks) &&
        s.blocks.every((b) => {
          const refs = new Set(b.refs ?? [])
          return (
            refs.size === (b.refs?.length ?? 0) &&
            [...refs].every((ref) => entities.has(ref)) &&
            unique(b.changes ?? []) &&
            (b.changes ?? []).every(
              (c) => refs.has(c.entityId) && character(c.actorId) && (!c.actorId || refs.has(c.actorId)),
            )
          )
        }) &&
        unique(s.changes) &&
        character(s.pov) &&
        new Set(s.refs).size === s.refs.length &&
        s.refs.every((ref) => entities.has(ref)) &&
        s.changes.every((c) => entities.has(c.entityId) && character(c.actorId)),
    )
  )
}

export function parseProject(value: unknown): Project {
  const result = supportedSnapshots.safeParse(value)
  if (!result.success) throw new Error('Fablet 프로젝트 형식이나 버전을 확인해 주세요.')
  const project: Project = { ...result.data, version: 2 }
  if (!validLinks(project)) throw new Error('중복된 ID 또는 끊어진 재료 연결이 있습니다.')
  return project
}

export async function importProject(file: File): Promise<Project> {
  const text = await file.text()
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error('올바른 JSON 파일을 선택해 주세요.')
  }
  // Preserve all internal links, but never overwrite the original project.
  return { ...parseProject(value), id: uid() }
}

export function exportProject(project: Project) {
  const file = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  const name = project.title.replace(/[<>:"/\\|?*]/g, '_').trim() || 'Fablet'
  link.download = name + '.json'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
