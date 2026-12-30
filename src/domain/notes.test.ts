import { it, expect } from 'vitest'
import { newProject } from './factory'
import { createNote, nextSpace, putNote, noteHeight, noteWidth } from './notes'
import { parseProject } from '../storage/snapshot'
import { compile } from '../features/review/compile'
import { diagnose } from '../features/review/diagnose'
import type { Note } from './model'

it('finds room after notes have been moved and wraps on narrow screens', () => {
  const notes: Note[] = []
  for (let i = 0; i < 12; i++) {
    const next = createNote(notes, 1000)
    expect(next.x + noteWidth).toBeLessThanOrEqual(1000)
    expect(
      notes.every((n) => Math.abs(n.x - next.x) >= noteWidth || Math.abs(n.y - next.y) >= noteHeight),
    ).toBe(true)
    notes.push(next)
  }
  notes[0].x += 10
  expect(nextSpace(notes, 350).y).toBeGreaterThan(notes[11].y)
  expect(nextSpace(notes.slice(1), 350).y).toBeLessThan(notes[11].y)
})

it('preserves notes in backups without affecting the manuscript, old projects or diagnostics', () => {
  const p = newProject('단편')
  expect(parseProject(p)).toEqual(p)
  const n = createNote([], 900)
  const notes = putNote([n], { ...n, text: '한 줄\n그리고 한 줄 더', color: 'blue', x: 45, y: 203 })
  const loaded = parseProject(JSON.parse(JSON.stringify({ ...p, notes })))
  expect(loaded.notes).toEqual(notes)
  expect(notes).toHaveLength(1)
  expect(compile(loaded)).toEqual(compile(p))
  expect(diagnose(loaded)).toEqual(diagnose(p))
  expect(() => parseProject({ ...p, notes: [n, n] })).toThrow()
  for (const patch of [{ x: -2 }, { y: 'bad' }, { color: 'unknown' }, { text: null }]) {
    expect(() => parseProject({ ...p, notes: [{ ...n, ...patch }] })).toThrow()
  }
})
