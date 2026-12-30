import { noteColors, uid, type Note } from './model'

export const noteWidth = 252
export const noteHeight = 224
export const edge = 32
const gap = 28

export function nextSpace(notes: Note[], width: number) {
  const columns = Math.max(1, Math.floor((width - edge * 2 + gap) / (noteWidth + gap)))
  for (let index = 0; ; index++) {
    const x = edge + (index % columns) * (noteWidth + gap)
    const y = edge + Math.floor(index / columns) * (noteHeight + gap)
    if (!notes.some((n) => Math.abs(n.x - x) < noteWidth + 8 && Math.abs(n.y - y) < noteHeight + 8))
      return { x, y }
  }
}

export function createNote(notes: Note[], width: number, point = nextSpace(notes, width)): Note {
  return { id: uid(), text: '', color: noteColors[notes.length % noteColors.length], ...point }
}

export function putNote(notes: Note[], note: Note) {
  return notes.some((n) => n.id === note.id)
    ? notes.map((n) => (n.id === note.id ? note : n))
    : [note, ...notes]
}
