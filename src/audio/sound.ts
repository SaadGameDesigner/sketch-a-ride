import { clamp } from '../core/math'
type Cue = 'press' | 'eraser' | 'snap' | 'portal' | 'land' | 'bonk' | 'bell' | 'pencil' | 'wheel'
export class Sound {
  private ctx?: AudioContext
  private bus?: GainNode
  private noise?: AudioBuffer
  private nextScratch = 0
  private nextTick = 0
  enabled = true
  constructor() {
    try {
      this.enabled = localStorage.getItem('sketch-a-ride:mute') !== '1'
    } catch {
      /* Private browsing */
    }
  }
  unlock() {
    if (!this.enabled || !window.AudioContext) return
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext())
      this.bus = c.createGain()
      this.bus.gain.value = 0.38
      this.bus.connect(c.destination)
      this.noise = c.createBuffer(1, Math.floor(c.sampleRate * 0.4), c.sampleRate)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
  }
  toggle() {
    this.enabled = !this.enabled
    try {
      localStorage.setItem('sketch-a-ride:mute', this.enabled ? '0' : '1')
    } catch {
      /* Memory only */
    }
    this.unlock()
    if (this.bus) this.bus.gain.value = this.enabled ? 0.38 : 0
  }
  play(cue: Cue, speed = 0) {
    const c = this.ctx,
      bus = this.bus
    if (!c || !bus || !this.enabled) return
    const time = c.currentTime
    const sound = (
      a: number,
      b: number,
      duration: number,
      volume: number,
      offset = 0,
      noise = false,
    ) => {
      const t = time + offset,
        gain = c.createGain()
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(volume, t + 0.004)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
      gain.connect(bus)
      if (noise) {
        const n = c.createBufferSource(),
          filter = c.createBiquadFilter()
        filter.type = 'bandpass'
        filter.frequency.value = a
        filter.Q.value = 0.85
        n.buffer = this.noise!
        n.connect(filter)
        filter.connect(gain)
        n.start(t)
        n.stop(t + duration)
      } else {
        const o = c.createOscillator()
        o.frequency.setValueAtTime(a, t)
        o.frequency.exponentialRampToValueAtTime(b, t + duration)
        o.connect(gain)
        o.start(t)
        o.stop(t + duration)
      }
    }
    switch (cue) {
      case 'press':
        sound(485, 280, 0.06, 0.18)
        break
      case 'snap':
        sound(780, 1200, 0.1, 0.18)
        break
      case 'portal':
        sound(350, 1050, 0.48, 0.14)
        sound(520, 1310, 0.33, 0.06, 0.09)
        break
      case 'eraser':
        sound(720, 0, 0.2, 0.42, 0, true)
        sound(1030, 0, 0.18, 0.33, 0.08, true)
        break
      case 'bonk':
        sound(190, 51, 0.32, 0.56)
        sound(980, 0, 0.2, 0.44, 0, true)
        sound(275, 610, 0.25, 0.23, 0.09)
        break
      case 'land':
        sound(138, 60, 0.12, 0.26)
        sound(950, 0, 0.14, 0.24, 0, true)
        break
      case 'bell':
        for (const d of [0, 0.13]) {
          sound(1610, 1600, 0.76, 0.26, d)
          sound(2780, 2775, 0.5, 0.1, d)
        }
        break
      case 'pencil':
        if (time > this.nextScratch) {
          this.nextScratch = time + 0.032
          sound(2150 + Math.random() * 620, 0, 0.11, 0.09, 0, true)
        }
        break
      case 'wheel':
        if (time > this.nextTick) {
          this.nextTick = time + clamp(21 / Math.max(speed, 1), 0.04, 0.16)
          sound(1600, 0, 0.066, 0.06, 0, true)
        }
    }
  }
}
