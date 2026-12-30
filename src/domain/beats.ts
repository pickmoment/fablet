import { uid, type StoryBlock, type Scene } from './model'

export function createProse(body = ''): StoryBlock {
  return { id: uid(), kind: 'prose', body, text: '', done: false }
}

export function createBeat(text = ''): StoryBlock {
  return { ...createProse(), kind: 'beat', text, type: '행동' }
}

// Changing the presentation must not erase beat details or reset its narrative state.
export function convertBlock(block: StoryBlock): StoryBlock {
  if (block.kind === 'beat') return { ...block, kind: 'prose' }
  return { ...block, kind: 'beat', type: block.type ?? '기타' }
}

export function blockLabel(block: StoryBlock, index: number) {
  return (block.kind === 'beat' ? '비트 ' : '본문 ') + (index + 1)
}

export function moveBlock(blocks: StoryBlock[], from: number, to: number) {
  if (from === to || from < 0 || to < 0 || from >= blocks.length || to >= blocks.length) return blocks
  const result = blocks.slice()
  result.splice(to, 0, ...result.splice(from, 1))
  return result
}

export function updateBlock(scene: Scene, id: string, patch: Partial<StoryBlock>) {
  return { blocks: scene.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)) }
}

export function sceneBody(scene: Scene) {
  return scene.blocks
    .filter((block) => block.body.trim())
    .map(({ body }) => body.replace(/\r\n?/g, '\n').replace(/^(?:[^\S\n]*\n)+|(?:\n[^\S\n]*)+$/g, ''))
    .join('\n\n')
}

export function sceneRefs(scene: Scene) {
  return [...new Set([...scene.refs, ...scene.blocks.flatMap((b) => b.refs ?? [])])]
}

export function orderedChanges(scene: Scene) {
  return [
    ...scene.changes.map((change) => ({ change, block: undefined, position: 0 })),
    ...scene.blocks.flatMap((block, i) =>
      (block.changes ?? []).map((change) => ({ change, block, position: i + 1 })),
    ),
  ]
}

// Preserve the original split command for free-form drafts followed by empty outline beats.
export function canDistribute(scene: Scene) {
  const [first, ...rest] = scene.blocks
  return (
    first.kind === 'prose' &&
    !!first.body.trim() &&
    !first.text &&
    !first.changes?.length &&
    rest.every((b) => b.kind === 'beat' && !b.body.trim())
  )
}

export function distributeBody(scene: Scene): Partial<Scene> | undefined {
  if (!canDistribute(scene)) return
  const [first, ...blocks] = scene.blocks
  const paragraphs = first.body.split(/\r?\n(?:[ \t]*\r?\n)+/).filter((p) => p.trim())
  paragraphs.forEach((body, i) => {
    blocks[i] = { ...(blocks[i] ?? createBeat('문단 ' + (i + 1))), body }
  })
  if (first.refs?.length) blocks[0].refs = [...new Set([...(blocks[0].refs ?? []), ...first.refs])]
  return { blocks }
}
