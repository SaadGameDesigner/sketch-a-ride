// All time values are seconds on the same AudioContext clock.
export const defaults = { music: 30, effects: 75, voice: 60 }
export type Channel = keyof typeof defaults
export type Loop = 'pencil.draw' | 'bike.roll' | 'bike.wind'

// Local randomness never advances the game's sequence.
let seed = (Date.now() ^ 0x51bc7321) >>> 0
export function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
export const vary = (range = 0.045) => 1 + (random() * 2 - 1) * range
export function smooth(param: AudioParam, value: number, time: number, tau = 0.018) {
  param.cancelScheduledValues(time)
  param.setTargetAtTime(value, time, tau)
}
export function gain(ctx: AudioContext, destination: AudioNode, volume = 1) {
  const node = ctx.createGain()
  node.gain.value = volume
  node.connect(destination)
  return node
}

// A cue owns even the strikes that have not started yet, including the late crash bell.
export class Patch {
  readonly output: GainNode
  private sources = new Set<AudioScheduledSourceNode>()
  constructor(
    readonly ctx: AudioContext,
    readonly noiseBuffer: AudioBuffer,
    destination: AudioNode,
    readonly at: number,
    private readonly done: () => void,
  ) {
    this.output = gain(ctx, destination)
  }
  start(source: AudioScheduledSourceNode, at: number, duration: number, offset = 0) {
    this.sources.add(source)
    source.onended = () => {
      source.disconnect()
      this.sources.delete(source)
      if (!this.sources.size) {
        this.output.disconnect()
        this.done()
      }
    }
    if (source instanceof AudioBufferSourceNode) source.start(at, offset)
    else source.start(at)
    source.stop(at + duration + 0.008)
  }
  cancel() {
    const t = this.ctx.currentTime
    smooth(this.output.gain, 0, t, 0.003)
    for (const source of this.sources) source.stop(t + 0.016)
    this.done()
  }
  envelope(at: number, length: number, volume: number, attack: number) {
    const env = gain(this.ctx, this.output, 0)
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(volume, at + attack)
    env.gain.exponentialRampToValueAtTime(0.00005, at + length)
    return env
  }
  tone(
    from: number,
    to: number,
    length: number,
    volume: number,
    delay = 0,
    type: OscillatorType = 'sine',
    attack = 0.005,
  ) {
    const t = this.at + delay
    const osc = this.ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(from, t)
    osc.frequency.exponentialRampToValueAtTime(to, t + length)
    osc.connect(this.envelope(t, length, volume, attack))
    this.start(osc, t, length)
    return osc
  }
  hiss(from: number, to: number, length: number, volume: number, delay = 0, attack = 0.008, q = 0.85) {
    const t = this.at + delay
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = q
    filter.frequency.setValueAtTime(from, t)
    filter.frequency.exponentialRampToValueAtTime(to, t + length)
    const source = this.ctx.createBufferSource()
    source.buffer = this.noiseBuffer
    source.connect(filter).connect(this.envelope(t, length, volume, attack))
    this.start(source, t, length, random() * 0.85)
  }
}

class Texture {
  private source: AudioBufferSourceNode
  private filter: BiquadFilterNode
  private level: GainNode
  private intensity = 0
  constructor(
    private ctx: AudioContext,
    bus: GainNode,
    noise: AudioBuffer,
    private id: Loop,
  ) {
    this.source = ctx.createBufferSource()
    this.source.buffer = noise
    this.source.loop = true
    this.filter = ctx.createBiquadFilter()
    this.filter.type = id === 'bike.wind' ? 'lowpass' : 'bandpass'
    this.filter.Q.value = id === 'pencil.draw' ? 0.74 : 0.5
    this.level = gain(ctx, bus, 0)
    this.source.connect(this.filter).connect(this.level)
    this.source.start(0, random())
  }
  update(speed: number, sustained = false) {
    const pencil = this.id === 'pencil.draw'
    const wind = this.id === 'bike.wind'
    const x = Math.min(1, Math.max(0, speed) / (pencil ? 950 : 600))
    if (!pencil && x && Math.abs(this.intensity - x) < 0.012 && this.intensity > 0) return
    if (this.intensity === x && (!pencil || !x)) return
    this.intensity = x
    const now = this.ctx.currentTime
    const volume = x === 0 ? 0 : pencil ? 0.068 + 0.14 * Math.sqrt(x) : wind ? 0.32 * x : 0.13 * x
    smooth(this.level.gain, volume, now, pencil ? 0.009 : 0.024)
    if (!x) return
    smooth(this.source.playbackRate, (0.63 + 0.86 * x) * (pencil ? vary(0.07) : 1), now, 0.035)
    smooth(
      this.filter.frequency,
      pencil ? (1200 + 1550 * x) * vary(0.1) : wind ? 220 + 390 * x : 180 + 580 * x,
      now,
      0.025,
    )
    // A stationary pen stops on its own, even if no pointerup is received.
    if (pencil && !sustained) this.level.gain.setTargetAtTime(0, now + 0.049, 0.012)
  }
}

export class Rack {
  readonly master: GainNode
  readonly channels: Record<Channel, GainNode>
  readonly loops: Record<Loop, Texture>
  private noise: AudioBuffer
  private active = { music: new Set<Patch>(), effects: new Set<Patch>(), voice: new Set<Patch>() }
  constructor(readonly ctx: AudioContext) {
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -12
    limiter.knee.value = 8
    limiter.ratio.value = 7
    limiter.attack.value = 0.004
    limiter.release.value = 0.14
    limiter.connect(ctx.destination)
    this.master = gain(ctx, limiter, 0)
    const effects = gain(ctx, this.master, 0)
    this.channels = { music: gain(ctx, this.master, 0), effects, voice: gain(ctx, this.master, 0) }
    this.noise = ctx.createBuffer(1, 2 * ctx.sampleRate, ctx.sampleRate)
    const data = this.noise.getChannelData(0)
    let grit = 1
    for (let i = 0; i < data.length; i++) {
      if (i % 239 === 0) grit = 0.35 + random() * 0.65
      data[i] = (random() * 2 - 1) * grit
    }
    this.loops = {
      'pencil.draw': new Texture(ctx, effects, this.noise, 'pencil.draw'),
      'bike.roll': new Texture(ctx, effects, this.noise, 'bike.roll'),
      'bike.wind': new Texture(ctx, effects, this.noise, 'bike.wind'),
    }
  }
  patch(group: Channel, at = this.ctx.currentTime, destination: AudioNode = this.channels[group]) {
    const active = this.active[group]
    const limit = group === 'music' ? 36 : group === 'voice' ? 1 : 12
    if (active.size >= limit) active.values().next().value?.cancel()
    const patch = new Patch(this.ctx, this.noise, destination, at, () => active.delete(patch))
    active.add(patch)
    return patch
  }
  stop(group: Channel) {
    for (const patch of this.active[group]) patch.cancel()
    if (group === 'effects') for (const texture of Object.values(this.loops)) texture.update(0)
  }
}
