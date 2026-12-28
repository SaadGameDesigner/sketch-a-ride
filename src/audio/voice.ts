import { gain, random, type Patch } from './engine'

// Mouth shapes. Frequencies in Hz, moving independently of the larynx.
const mouth = {
  m: [375, 1080, 2220],
  u: [480, 1070, 2820],
  o: [630, 1170, 2680],
  a: [920, 1540, 2740],
  e: [710, 2180, 3020],
  i: [410, 2490, 3250],
  uh: [685, 1380, 2560],
}
type Frame = [number, number, keyof typeof mouth, number] // position, Hz, vowel, energy
function gesture(seconds: number, ...frames: Frame[]) {
  return { seconds, frames }
}
export const gestures = {
  'voice.hmm': gesture(
    0.35,
    [0, 371, 'm', 0],
    [0.16, 358, 'm', 0.7],
    [0.53, 324, 'm', 0.62],
    [0.88, 514, 'u', 0.93],
    [1, 529, 'u', 0],
  ),
  'voice.huh': gesture(
    0.3,
    [0, 385, 'uh', 0],
    [0.14, 364, 'uh', 0.22],
    [0.39, 360, 'a', 1],
    [0.79, 524, 'uh', 0.88],
    [1, 549, 'uh', 0],
  ),
  'voice.woohoo': gesture(
    0.65,
    [0, 347, 'm', 0],
    [0.13, 433, 'u', 0.8],
    [0.29, 542, 'o', 0.86],
    [0.42, 464, 'u', 0.06],
    [0.5, 425, 'u', 0.1],
    [0.67, 610, 'u', 1],
    [0.84, 538, 'o', 0.8],
    [1, 384, 'u', 0],
  ),
  'voice.heh': gesture(
    0.25,
    [0, 424, 'e', 0],
    [0.15, 405, 'e', 0.23],
    [0.3, 482, 'e', 1],
    [0.66, 393, 'e', 0.79],
    [1, 339, 'uh', 0],
  ),
  'voice.panic': gesture(
    0.7,
    [0, 430, 'uh', 0],
    [0.12, 557, 'a', 0.83],
    [0.28, 595, 'a', 0.93],
    [0.56, 544, 'a', 0.72],
    [0.81, 441, 'a', 0.57],
    [1, 304, 'o', 0],
  ),
  'voice.oof': gesture(
    0.2,
    [0, 464, 'o', 0],
    [0.09, 429, 'o', 1],
    [0.28, 335, 'u', 0.98],
    [0.68, 244, 'u', 0.57],
    [1, 212, 'm', 0],
  ),
  'voice.dizzy': gesture(
    0.55,
    [0, 388, 'uh', 0],
    [0.14, 362, 'uh', 0.89],
    [0.37, 298, 'uh', 0.54],
    [0.62, 372, 'o', 0.75],
    [0.86, 282, 'uh', 0.52],
    [1, 253, 'm', 0],
  ),
  'voice.effort': gesture(
    0.45,
    [0, 328, 'm', 0],
    [0.13, 345, 'm', 0.56],
    [0.65, 440, 'm', 0.95],
    [0.8, 464, 'uh', 0.78],
    [1, 308, 'uh', 0],
  ),
  'voice.yippee': gesture(
    0.6,
    [0, 397, 'i', 0],
    [0.18, 532, 'i', 0.85],
    [0.32, 491, 'i', 0.1],
    [0.39, 459, 'e', 0],
    [0.51, 514, 'e', 0.8],
    [0.72, 620, 'i', 1],
    [0.93, 539, 'i', 0.56],
    [1, 485, 'i', 0],
  ),
  'voice.aww': gesture(
    0.45,
    [0, 495, 'a', 0],
    [0.15, 477, 'a', 0.96],
    [0.36, 359, 'o', 0.79],
    [0.75, 295, 'o', 0.57],
    [1, 278, 'u', 0],
  ),
}
export type Voice = keyof typeof gestures

// A rounded glottal pulse with a breathy release, then three moving formants.
// Variations change inflection, phrasing and vibrato rather than changing character.
export function speak(p: Patch, id: Voice, variant: number) {
  const { seconds, frames } = gestures[id]
  const v = variant % 3
  const ctx = p.ctx
  const length = seconds * [1, 0.963, 1.04][v]
  const samples = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate)
  const data = samples.getChannelData(0)
  const tremolo = id === 'voice.effort' ? 22 : id === 'voice.panic' ? 12 : 6.7
  let phase = 0,
    frame = 0
  for (let i = 0; i < data.length; i++) {
    const x = i / data.length,
      t = i / ctx.sampleRate
    while (x > frames[frame + 1][0]) frame++
    const [start, hz, , level] = frames[frame],
      [end, next, , target] = frames[frame + 1]
    const a = (x - start) / (end - start)
    const f = a * a * (3 - 2 * a)
    const wobble = Math.sin(t * tremolo * Math.PI * 2 + v)
    const pitch =
      (hz + (next - hz) * f) *
      (1 + [0, 0.041, -0.039][v] + wobble * 0.014 + (v - 1) * 0.021 * Math.sin(6 * x))
    phase = (phase + pitch / ctx.sampleRate) % 1
    // Slow opening and a quicker closure supply harmonics for the vowel filters.
    const pulse =
      phase < 0.54
        ? 0.5 - 0.5 * Math.cos((Math.PI * phase) / 0.54)
        : phase < 0.64
          ? 0.5 + 0.5 * Math.cos((Math.PI * (phase - 0.54)) / 0.1)
          : 0
    const breath = (random() - 0.5) * (0.08 + 0.26 * Math.exp(-x * 18) + 0.24 * x ** 9)
    const energy = (level + (target - level) * f) * (1 + wobble * (tremolo > 10 ? 0.125 : 0.042))
    data[i] = energy * (1.19 * (pulse - 0.32) + 0.16 * Math.sin((phase - 0.125) * 2 * Math.PI) + breath)
  }
  const source = ctx.createBufferSource()
  source.buffer = samples
  const warmth = ctx.createBiquadFilter()
  warmth.type = 'lowpass'
  warmth.frequency.value = 1200
  source.connect(warmth).connect(gain(ctx, p.output, 0.26))
  for (let i = 0; i < 3; i++) {
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = [2.3, 4, 5][i]
    for (const [x, , vowel] of frames)
      filter.frequency.linearRampToValueAtTime(mouth[vowel][i], p.at + x * length)
    source.connect(filter).connect(gain(ctx, p.output, [0.56, 0.62, 0.26][i]))
  }
  if (id === 'voice.oof') p.hiss(1800, 3500, 0.074, 0.2, length * 0.66, 0.016)
  if (id === 'voice.woohoo' || id === 'voice.huh' || id === 'voice.heh')
    p.hiss(1360, 930, 0.095, 0.15, id === 'voice.woohoo' ? length * 0.38 : 0, 0.02)
  source.connect(gain(ctx, p.output, 0.042))
  p.start(source, p.at, length)
}
