import { gain, smooth, type Rack, type Patch } from './engine'

export const bpm = 105
const step = 30 / bpm // eighth note
// 'Pencil Paths' — original 32 bars in D. The low note is the bass, then a close voicing.
const voicings = {
  D: [38, 57, 62, 66, 71],
  A: [33, 57, 61, 64, 71],
  G: [31, 55, 59, 62, 69],
  Bm: [35, 54, 57, 62, 66],
  Em: [40, 55, 59, 62, 66],
  F: [42, 57, 61, 64, 69],
  Df: [42, 57, 62, 66, 69],
  As: [33, 55, 59, 62, 64],
}
type Bar = [keyof typeof voicings, number[]]
const score: Bar[] = [
  ['D', [66, 0, 69, 71, 0, 69, 64, 0]],
  ['G', [62, 0, 0, 59, 62, 0, 0, 0]],
  ['Bm', [0, 66, 69, 0, 74, 0, 71, 69]],
  ['A', [64, 0, 0, 0, 0, 61, 64, 0]],
  ['Df', [66, 0, 0, 69, 0, 66, 64, 0]],
  ['Em', [62, 64, 0, 0, 67, 0, 71, 0]],
  ['As', [69, 0, 67, 64, 0, 0, 62, 0]],
  ['A', [61, 0, 0, 0, 0, 0, 0, 64]],
  ['D', [66, 0, 69, 71, 0, 74, 0, 69]],
  ['G', [71, 0, 0, 67, 62, 0, 0, 0]],
  ['F', [61, 0, 64, 0, 66, 69, 0, 64]],
  ['Bm', [62, 0, 0, 0, 0, 59, 62, 0]],
  ['G', [67, 0, 0, 66, 64, 0, 62, 0]],
  ['Df', [0, 57, 62, 0, 66, 0, 0, 64]],
  ['A', [61, 64, 0, 0, 69, 0, 61, 0]],
  ['D', [62, 0, 0, 0, 0, 0, 0, 0]],
  ['Bm', [0, 71, 0, 69, 66, 0, 0, 62]],
  ['F', [61, 0, 0, 64, 0, 66, 0, 69]],
  ['G', [67, 0, 62, 0, 0, 59, 62, 0]],
  ['D', [66, 0, 0, 0, 0, 64, 62, 0]],
  ['Em', [59, 0, 0, 62, 64, 0, 67, 0]],
  ['Bm', [66, 0, 69, 0, 0, 71, 0, 74]],
  ['G', [0, 71, 69, 0, 67, 0, 62, 0]],
  ['A', [64, 0, 0, 0, 0, 0, 61, 64]],
  ['D', [66, 0, 69, 71, 0, 69, 64, 66]],
  ['Em', [67, 0, 0, 64, 59, 0, 62, 0]],
  ['Df', [0, 66, 69, 0, 74, 0, 69, 0]],
  ['G', [71, 0, 0, 67, 0, 0, 62, 0]],
  ['Bm', [66, 0, 0, 62, 0, 59, 61, 62]],
  ['G', [67, 0, 69, 0, 0, 71, 67, 0]],
  ['As', [69, 0, 0, 64, 62, 0, 61, 0]],
  ['D', [62, 0, 0, 0, 0, 0, 57, 0]],
]
// Crossfade stems on a single transport. No transition resets the bar or beat.
const mixes = {
  // strings, felt keys, bass, percussion, wood, airy harmonics
  menu: [0.93, 0.91, 0.66, 0.51, 0.67, 0],
  drawing: [0.68, 0.16, 0.21, 0.04, 0.09, 0],
  riding: [0.87, 0.51, 1, 0.92, 0.45, 0],
  airborne: [0.84, 0.38, 0.65, 0.32, 0.19, 0.88],
  crash: [0.18, 0.04, 0.12, 0, 0, 0],
  retry: [0.43, 0.1, 0.16, 0, 0.1, 0],
  victory: [0.46, 0.11, 0.28, 0.09, 0, 0],
  shop: [0.84, 0.39, 0.46, 0.14, 1, 0],
}
export type MusicState = keyof typeof mixes
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)

function string(p: Patch, f: number, v: number) {
  // Short bright pick, then a slightly detuned decaying string.
  p.tone(f * 1.004, f, 1.04, 0.192 * v, 0, 'triangle', 0.004)
  p.tone(f * 2.003, f * 1.999, 0.51, 0.058 * v, 0.002)
  p.tone(f * 3.011, f * 3, 0.24, 0.028 * v)
  p.hiss(1920, 580, 0.087, 0.065 * v, 0, 0.002)
}
function keys(p: Patch, f: number, v: number) {
  p.tone(f * 1.001, f, 1.61, 0.164 * v, 0, 'sine', 0.014)
  p.tone(f * 0.997, f * 0.997, 1.42, 0.067 * v, 0.004, 'sine', 0.018)
  p.tone(f * 2.002, f * 2.002, 0.65, 0.042 * v)
  p.tone(f * 3.02, f * 3.02, 0.27, 0.026 * v)
}
function wood(p: Patch, f: number) {
  p.tone(f, f, 0.72, 0.141, 0, 'sine', 0.003)
  p.tone(f * 3.99, f * 3.99, 0.109, 0.023)
  p.hiss(950, 450, 0.091, 0.077)
}

export class Theme {
  private layers: GainNode[]
  private next = 0
  private tick = 0
  private timer?: number
  private state?: MusicState
  constructor(private rack: Rack) {
    this.layers = mixes.menu.map(() => gain(rack.ctx, rack.channels.music, 0))
  }
  mix(state: MusicState) {
    if (this.state === state) return
    const t = this.rack.ctx.currentTime
    this.layers.forEach((node, i) =>
      smooth(
        node.gain,
        mixes[state][i],
        t,
        this.state === undefined ? 0.02 : state === 'crash' ? 0.031 : 0.085,
      ),
    )
    this.state = state
  }
  start() {
    if (this.timer !== undefined) return
    this.next = this.rack.ctx.currentTime + 0.025
    this.schedule()
    this.timer = window.setInterval(() => this.schedule(), 45)
  }
  stop() {
    if (this.timer !== undefined) window.clearInterval(this.timer)
    this.timer = undefined
    this.rack.stop('music')
  }
  private schedule() {
    const t = this.rack.ctx.currentTime
    while (this.next < t + 0.165) {
      if (this.next >= t - 0.01) this.playStep(this.tick, this.next)
      this.tick = (this.tick + 1) % (score.length * 8)
      this.next += step
    }
  }
  private playStep(tick: number, at: number) {
    const bar = Math.floor(tick / 8),
      i = tick % 8
    const [chord, tune] = score[bar]
    const notes = voicings[chord]
    const slot = at + (i % 2 ? 0.016 : 0)
    const layer = (n: number, offset = 0) => this.rack.patch('music', slot + offset, this.layers[n])
    const pick = bar >= 16 ? [2, 0, 4, 1, 3, 0, 2, 0] : [1, 0, 3, 0, 2, 4, 0, 0]
    if (pick[i]) string(layer(0), hz(notes[pick[i]]), i === 0 ? 0.91 : 0.66)
    if (i === 0 && bar % 2 === 0) string(layer(0, 0.022), hz(notes[3]), 0.43)
    if (tune[i]) keys(layer(1), hz(tune[i]), i % 2 ? 0.78 : 0.94)
    if (i === 0 || i === 4 || (i === 7 && bar % 4 === 2)) {
      const f = hz(notes[0] + (i === 4 ? 7 : i === 7 ? 12 : 0))
      const bass = layer(2)
      bass.tone(f * 1.025, f, i === 7 ? 0.47 : 1.35, 0.265, 0, 'sine', 0.018)
      bass.tone(f * 2, f * 2, 0.65, 0.062, 0, 'triangle', 0.009)
    }
    const beat = layer(3)
    if (i === 0 || i === 4) {
      beat.tone(133, 54, 0.32, 0.225, 0, 'sine', 0.006)
      beat.hiss(465, 110, 0.078, 0.126)
    } else if (i % 2 === 0) {
      beat.hiss(1850, 690, 0.17, 0.14, 0, 0.005)
      beat.tone(i === 2 ? 399 : 460, 245, 0.109, 0.083, 0, 'triangle')
    } else beat.hiss(6700, 3100, 0.093, i === 3 ? 0.057 : 0.038)
    if ((bar % 2 === 1 && (i === 3 || i === 6)) || (bar % 4 === 2 && i === 1))
      wood(layer(4), hz(notes[i === 6 ? 2 : 3] + 12))
    if (i === 0 || i === 4 || i === 7) {
      const f = hz(notes[i === 4 ? 3 : 2] + 12)
      layer(5).tone(f * 0.996, f, 1.29, 0.088, 0, 'sine', 0.17)
    }
  }
}
