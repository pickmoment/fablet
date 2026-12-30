import { expect, it } from 'vitest'
import { allScenes } from './model'
import { newProject } from './factory'
import {
  createBeat,
  convertBlock,
  createProse,
  distributeBody,
  moveBlock,
  orderedChanges,
  sceneBody,
  sceneRefs,
} from './beats'
import { compile } from '../features/review/compile'
import { diagnose } from '../features/review/diagnose'
import { parseProject } from '../storage/snapshot'
import { removeEntity } from './structure'

function setup() {
  const p = newProject('해질녘')
  p.entities = [{ kind: 'item', id: 'key', name: '열쇠', description: '' }]
  const s = allScenes(p)[0]
  s.blocks = [
    createProse('문이 닫혔다.'),
    {
      ...createBeat('찾기'),
      body: '  열쇠가 발에 채였다.',
      refs: ['key'],
      changes: [
        { action: 'get', id: 'get', entityId: 'key' },
        { action: 'plant', id: 'plant', entityId: 'key' },
      ],
    },
    {
      ...createBeat('열기'),
      body: '문이 열렸다.',
      refs: ['key'],
      changes: [
        { action: 'use', id: 'use', entityId: 'key' },
        { action: 'payoff', id: 'payoff', entityId: 'key' },
      ],
    },
  ]
  return { p, s }
}
it('moves prose between beats and reorders passages, references and changes', () => {
  const { p, s } = setup()
  expect(compile(p).text).toBe('문이 닫혔다.\n\n  열쇠가 발에 채였다.\n\n문이 열렸다.')
  const prev = s.blocks
  s.blocks = moveBlock(s.blocks, 0, 1)
  expect(compile(p).text).toBe('  열쇠가 발에 채였다.\n\n문이 닫혔다.\n\n문이 열렸다.')
  s.blocks = moveBlock(s.blocks, 0, 2)
  expect(s.blocks[0]).toBe(prev[0])
  expect(sceneRefs(s)).toEqual(['key'])
  expect(orderedChanges(s).map((c) => c.change.action)).toEqual(['use', 'payoff', 'get', 'plant'])
  expect(compile(p).text).toBe('문이 닫혔다.\n\n문이 열렸다.\n\n  열쇠가 발에 채였다.')
  s.blocks.shift()
  expect(compile(p).sceneCount).toBe(1)
  expect(compile(p).text).toBe('문이 열렸다.\n\n  열쇠가 발에 채였다.')
})
it('identifies ownership and foreshadowing errors within a scene in beat order', () => {
  const { p, s } = setup()
  expect(diagnose(p)).toEqual([])
  s.blocks.reverse()
  const issues = diagnose(p)
  expect(issues.map((i) => i.level)).toEqual(['warning', 'error'])
  expect(issues.every((i) => i.message.includes('비트 1') && i.sceneId === s.id)).toBe(true)
})
it('keeps old checklist beats usable and moves prose without overwriting existing passages', () => {
  const { p, s } = setup()
  expect(distributeBody(s)).toBeUndefined()
  const body = '하나\n  둘\n\n셋'
  s.blocks = [
    { ...createProse(body), refs: ['key'] },
    { ...createBeat('시작'), id: 'old', done: true },
  ]
  expect(parseProject(p)).toEqual(p)
  const divided = { ...s, ...distributeBody(s) }
  expect(divided.blocks[0]).toMatchObject({ id: 'old', done: true, body: '하나\n  둘' })
  expect(divided.blocks[1].body).toBe('셋')
  expect(sceneBody(divided)).toBe(body)
  expect(divided.blocks[0].refs).toEqual(['key'])
  expect(divided.blocks).toHaveLength(2)
})
it('keeps metadata on a round trip and evaluates prose changes in place', () => {
  const { p, s } = setup()
  const before = compile(p).text
  const original = s.blocks[1]
  s.blocks[1] = convertBlock(original)
  expect(s.blocks[1].kind).toBe('prose')
  expect(compile(p).text).toBe(before)
  expect(diagnose(p)).toEqual([])
  expect(convertBlock(allScenes(parseProject(p))[0].blocks[1])).toEqual(original)
  expect(distributeBody(s)).toBeUndefined()
})
it('validates beat references on import, and cleans up beat links on removal', () => {
  const { p, s } = setup()
  expect(parseProject(JSON.parse(JSON.stringify(p)))).toEqual(p)
  const [cleaned] = allScenes(parseProject(removeEntity(p, 'key')))
  expect(orderedChanges(cleaned)).toHaveLength(0)
  expect(sceneRefs(cleaned)).toHaveLength(0)
  expect(sceneBody(cleaned)).toEqual(sceneBody(s))
  s.blocks[0].refs = ['ghost']
  expect(() => parseProject(p)).toThrow('연결')
})
