export const styles = { soft: '저소음', mechanical: '기계식', typewriter: '타자기' } as const
export type Style = keyof typeof styles
export type Stroke = 'letter' | 'space' | 'enter' | 'erase'
export interface SoundSettings {
  enabled: boolean
  style: Style
  volume: number
}
export const defaults: SoundSettings = { enabled: false, style: 'soft', volume: 35 }

export function validateSettings(value: unknown): SoundSettings {
  if (!value || typeof value !== 'object') return defaults
  const { enabled, style, volume } = value as Partial<SoundSettings>
  if (
    typeof enabled !== 'boolean' ||
    typeof style !== 'string' ||
    !Object.hasOwn(styles, style) ||
    typeof volume !== 'number' ||
    !Number.isInteger(volume) ||
    volume < 0 ||
    volume > 100
  )
    return defaults
  return { enabled, style, volume }
}

// A single Korean keystroke can both commit a syllable and start the next one.
export function createStrokeDetector() {
  let previous = -Infinity
  let composing = false
  return ({
    inputType,
    data,
    isComposing,
    timeStamp,
  }: Pick<InputEvent, 'inputType' | 'data' | 'isComposing' | 'timeStamp'>): Stroke | undefined => {
    let stroke: Stroke
    switch (inputType) {
      case 'insertLineBreak':
      case 'insertParagraph':
        stroke = 'enter'
        break
      case 'deleteContentBackward':
      case 'deleteContentForward':
        stroke = 'erase'
        break
      case 'insertCompositionText':
      case 'insertText':
        if (!data) return
        stroke = data === ' ' ? 'space' : data === '\n' ? 'enter' : 'letter'
        break
      default:
        return
    }
    const ime = isComposing || inputType === 'insertCompositionText'
    if ((ime || composing) && timeStamp - previous < 22) return
    previous = timeStamp
    composing = ime
    return stroke
  }
}

// Synthesize the case resonance, key impact and return spring once per key family.
const profiles = {
  soft: { base: 340, noise: 0.18, brightness: 0.24, ring: 0.045, release: 0.1 },
  mechanical: { base: 520, noise: 0.48, brightness: 0.72, ring: 0.18, release: 0.32 },
  typewriter: { base: 695, noise: 0.64, brightness: 0.95, ring: 0.31, release: 0.5 },
}
export function renderStroke(samples: Float32Array, rate: number, style: Style, stroke: Stroke) {
  const { base, noise, brightness, ring, release } = profiles[style]
  const scale = { letter: 1, space: 0.66, enter: 0.79, erase: 1.18 }[stroke]
  const omega = 2 * Math.PI * base * scale
  const metal = style === 'typewriter'
  const rebound = metal ? 0.043 : 0.029
  let peak = 0
  for (const [offset, weight, pitch] of [
    [0, 1, 1],
    [rebound, release, 1.32],
  ]) {
    let low = 0
    const start = Math.round(offset * rate)
    for (let i = start; i < samples.length; i++) {
      const t = (i - start) / rate
      low += brightness * (Math.random() * 2 - 1 - low)
      const phase = omega * pitch * t
      const thump = (0.44 * Math.sin(phase) + 0.21 * Math.sin(phase * 1.67)) * Math.exp(-155 * t)
      const snap = noise * low * Math.exp(-320 * t)
      const spring = ring * Math.sin(phase * 3.82) * Math.exp(-(metal ? 70 : 210) * t)
      const tail =
        metal && stroke === 'enter' ? 0.095 * Math.sin(2 * Math.PI * 1840 * t) * Math.exp(-26 * t) : 0
      samples[i] += weight * Math.min(1, t * 8000) * (thump + snap + spring + tail)
      peak = Math.max(peak, Math.abs(samples[i]))
    }
  }
  const level = (style === 'soft' ? 0.45 : 0.62) / peak
  for (let i = 0; i < samples.length; i++) samples[i] *= level
}
