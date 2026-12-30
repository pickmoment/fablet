import { it, expect } from 'vitest'
import { sampleProject } from './sample'
import { parseProject } from '../storage/snapshot'
import { allScenes } from './model'
import { linkEntity, placeScene, removeEntity, moveSection } from './structure'

it('relocates scenes across chapters without losing changes or mutating the original', () => {
  const p = sampleProject()
  const first = allScenes(p)[0]
  const next = placeScene(p, first, p.acts[0].chapters[1].id, 1)
  expect(allScenes(next)).toHaveLength(9)
  expect(allScenes(next)[3]).toBe(first)
  expect(allScenes(p)[0]).toBe(first)
  expect(parseProject(next)).toEqual(next)
})
it('does not duplicate references, and removes stale changes and viewpoints on deletion', () => {
  const p = sampleProject()
  const first = allScenes(p)[0]
  expect(linkEntity(p, first.id, 'aria')).toBe(p)
  const next = removeEntity(p, 'aria')
  expect(allScenes(next).every((s) => !s.refs.includes('aria') && s.pov !== 'aria')).toBe(true)
  expect(parseProject(next)).toEqual(next)
})
it('moves a populated chapter to another act and reorders acts', () => {
  const p = sampleProject()
  const [act] = p.acts
  p.acts.push({ id: 'test', title: 'Act', chapters: [] })
  const q = moveSection(p, { act: 'test', chapter: act.chapters[0].id, title: 'Chapter', position: 0 })
  expect(q.acts[0].chapters).toHaveLength(2)
  const next = moveSection(q, { act: 'test', position: 0, title: 'First' })
  expect(allScenes(next)).toEqual(allScenes(p))
  expect(next.acts[0].chapters[0].title).toBe('Chapter')
  expect(parseProject(next)).toEqual(next)
})
