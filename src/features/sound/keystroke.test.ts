import { it, expect } from 'vitest'
import { createStrokeDetector, defaults, renderStroke, validateSettings } from './keystroke'

it('defaults to silence and ignores invalid saved options', () => {
  expect(defaults.enabled).toBe(false)
  const options = { enabled: true, style: 'typewriter', volume: 52 }
  expect(validateSettings(options)).toEqual(options)
  for (const patch of [
    { volume: -1 },
    { volume: 101 },
    { volume: NaN },
    { style: 'unknown' },
    { enabled: 1 },
  ]) {
    expect(validateSettings({ ...options, ...patch })).toEqual(defaults)
  }
})

it('distinguishes keystrokes from paste, cut, drag, undo and IME duplicates', () => {
  const detect = createStrokeDetector()
  const input = (inputType: string, data: string | null, timeStamp: number) =>
    detect({ inputType, data, timeStamp, isComposing: inputType === 'insertCompositionText' })
  expect(input('insertCompositionText', 'ㅎ', 0)).toBe('letter')
  expect(input('insertCompositionText', '하', 75)).toBe('letter')
  expect(input('insertText', '하', 76)).toBeUndefined()
  expect(input('insertCompositionText', '', 78)).toBeUndefined()
  expect(input('insertCompositionText', 'ㄴ', 150)).toBe('letter')
  expect(input('insertText', ' ', 200)).toBe('space')
  expect(input('insertLineBreak', null, 205)).toBe('enter')
  expect(input('deleteContentBackward', null, 300)).toBe('erase')
  for (const type of ['insertFromPaste', 'historyUndo', 'historyRedo', 'deleteByCut', 'insertFromDrop']) {
    expect(input(type, '글', 400)).toBeUndefined()
  }
})

it.each(['soft', 'mechanical', 'typewriter'] as const)('renders bounded, decaying %s key sounds', (style) => {
  for (const key of ['letter', 'space', 'enter', 'erase'] as const) {
    const samples = new Float32Array(8640)
    renderStroke(samples, 48000, style, key)
    expect(samples[0]).toBe(0)
    expect(Math.max(...samples.map(Math.abs))).toBeGreaterThan(0.3)
    expect(Math.max(...samples.map(Math.abs))).toBeLessThan(0.7)
    expect(Math.abs(samples.at(-1)!)).toBeLessThan(0.01)
  }
})
