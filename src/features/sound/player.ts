import { renderStroke, type SoundSettings, type Stroke } from './keystroke'

export class TypingPlayer {
  private context?: AudioContext
  private output?: GainNode
  private buffers = new Map<string, AudioBuffer>()
  private idle?: number

  stop() {
    window.clearTimeout(this.idle)
    this.output?.disconnect()
    this.output = undefined
    void this.context?.close().catch(() => {})
    this.context = undefined
    this.buffers.clear()
  }

  setVolume(value: number) {
    if (this.output) this.output.gain.value = 0.65 * (value / 100) ** 1.4
  }

  async play({ style, volume }: SoundSettings, stroke?: Stroke) {
    if (!volume) return
    const ctx = (this.context ??= new AudioContext({ latencyHint: 'interactive' }))
    if (!this.output) {
      this.output = ctx.createGain()
      this.output.connect(ctx.destination)
    }
    this.setVolume(volume)
    window.clearTimeout(this.idle)
    this.idle = window.setTimeout(() => this.stop(), 30000)
    if (ctx.state !== 'running') {
      const requested = performance.now()
      await ctx.resume()
      if (this.context !== ctx || performance.now() - requested > 350) return
    }
    const pattern: Stroke[] = stroke ? [stroke] : ['letter', 'letter', 'space', 'letter', 'enter']
    const now = ctx.currentTime
    pattern.forEach((key, i) => {
      const id = style + ':' + key
      let buffer = this.buffers.get(id)
      if (!buffer) {
        buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.18), ctx.sampleRate)
        renderStroke(buffer.getChannelData(0), ctx.sampleRate, style, key)
        this.buffers.set(id, buffer)
      }
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.playbackRate.value = 0.965 + Math.random() * 0.07
      source.connect(this.output!)
      source.onended = () => source.disconnect()
      source.start(now + i * 0.115)
    })
  }
}
