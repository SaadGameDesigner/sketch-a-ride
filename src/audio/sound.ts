import { defaults, Rack, random, smooth, type Channel, type Loop } from './engine'
import { patches, type Effect } from './effects'
import { gestures, speak, type Voice } from './voice'
import { Theme, type MusicState } from './theme'
import type { Ride } from '../physics/ride'

type Cue = Effect | Voice
const prefix = 'sketch-a-ride:'
const channels = Object.keys(defaults) as Channel[]
export class Sound {
  private rack?: Rack
  private theme?: Theme
  private state: MusicState = 'menu'
  private platformMuted = false
  private readonly recent = new Map<Cue, number>()
  private lastVoice?: Voice
  private nextVoice = 0
  private variant = 0
  private lastPedal = -1
  private airborneAt?: number
  private takeoffAngle = 0
  private rotated = false
  private nextStrain = 0
  enabled = true
  musicEnabled = true
  readonly volume = { ...defaults }

  constructor(private readonly persist = true, readPreferences = persist) {
    if (readPreferences)
      try {
        this.enabled = localStorage.getItem(prefix + 'mute') !== '1'
        this.musicEnabled = localStorage.getItem(prefix + 'music') !== '0'
        const saved = JSON.parse(localStorage.getItem(prefix + 'mix') ?? '{}')
        for (const k of channels)
          if (Number.isFinite(saved?.[k])) this.volume[k] = Math.max(0, Math.min(100, saved[k]))
      } catch {
        /* Defaults are valid without storage. */
      }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.reset()
      this.applyMix()
    })
  }
  private save(key: string, value: string) {
    if (this.persist)
      try {
        localStorage.setItem(prefix + key, value)
      } catch {
        /* Keep session settings. */
      }
  }
  private get audible() {
    return this.enabled && !this.platformMuted && !document.hidden
  }
  unlock() {
    if (!this.audible || !window.AudioContext) return
    try {
      if (!this.rack) {
        const ctx = new AudioContext()
        this.rack = new Rack(ctx)
        this.theme = new Theme(this.rack)
        this.applyMix()
      }
      const ctx = this.rack.ctx
      if (ctx.state !== 'running') void ctx.resume().catch(() => {})
    } catch {
      /* A blocked device must not block a ride. */
    }
  }
  private applyMix() {
    const rack = this.rack
    if (!rack) return
    const t = rack.ctx.currentTime
    smooth(rack.master.gain, this.audible ? 0.9 : 0, t, 0.008)
    for (const k of channels) smooth(rack.channels[k].gain, this.volume[k] / 100, t)
    if (this.audible && this.musicEnabled && this.volume.music > 0) {
      this.theme?.mix(this.state)
      this.theme?.start()
    } else this.theme?.stop()
  }
  toggle() {
    this.enabled = !this.enabled
    this.save('mute', this.enabled ? '0' : '1')
    if (!this.enabled) this.reset()
    else this.unlock()
    this.applyMix()
  }
  setPlatformMuted(muted: boolean) {
    this.platformMuted = muted
    if (muted) this.reset()
    this.applyMix()
  }
  toggleMusic() {
    this.musicEnabled = !this.musicEnabled
    this.save('music', this.musicEnabled ? '1' : '0')
    this.applyMix()
  }
  setVolume(channel: Channel, level: number) {
    if (!Number.isFinite(level)) return
    this.volume[channel] = Math.round(Math.min(100, Math.max(0, level)))
    this.save('mix', JSON.stringify(this.volume))
    this.applyMix()
  }
  mix(state: MusicState) {
    if (state === this.state) return
    this.state = state
    this.theme?.mix(state)
  }
  texture(id: Loop, speed: number, hold = false) {
    if (this.audible) this.rack?.loops[id].update(speed, hold)
  }
  // Cancel all action-scoped voices, contact loops and delayed strikes, not the theme.
  reset() {
    this.rack?.stop('effects')
    this.rack?.stop('voice')
    this.lastPedal = -1
    this.airborneAt = undefined
    this.nextStrain = 0
    this.rotated = false
    for (const id of this.recent.keys()) if (id !== 'bike.bell') this.recent.delete(id)
  }
  private react(id: Voice, chance: number, delay = 0, interrupt = false) {
    const rack = this.rack
    if (!rack || !this.audible || this.volume.voice === 0) return
    const t = rack.ctx.currentTime
    if (interrupt) rack.stop('voice')
    if (id === this.lastVoice || (!interrupt && t < this.nextVoice) || random() >= chance) return
    this.lastVoice = id
    this.variant = (this.variant + 1 + Math.floor(random() * 2)) % 3
    this.nextVoice = t + delay + 2.6 + random() * 1.25
    speak(rack.patch('voice', t + delay), id, this.variant)
  }
  // Auditioning a named voice replaces the current gesture. Gameplay uses react().
  play(id: Cue, value = 1, solo = false) {
    const rack = this.rack
    if (!rack || !this.audible) return
    if (id in gestures) {
      if (solo) speak(rack.patch('voice'), id as Voice, value)
      else this.react(id as Voice, 0.55)
      return
    }
    const now = rack.ctx.currentTime
    const elapsed = now - (this.recent.get(id) ?? -10)
    if (!solo) {
      if ((id === 'pencil.pin' && elapsed < 0.1) || (id === 'ui.press' && elapsed < 0.04)) return
      if (id === 'bike.land' || id === 'bike.hardLand') {
        if (
          now - (this.recent.get('bike.land') ?? -10) < 0.16 ||
          now - (this.recent.get('bike.hardLand') ?? -10) < 0.16
        )
          return
      }
    }
    this.recent.set(id, now)
    if (!solo && id === 'bike.bell' && elapsed < 2.1) value *= 0.63
    const offset = id === 'wallet.payout' && !solo ? 0.61 : 0
    patches[id as Effect](rack.patch('effects', now + offset), value)
    if (solo) return
    switch (id) {
      case 'bike.bell':
        this.react('voice.heh', 0.24, 0.13)
        break
      case 'bike.stunt':
        this.react('voice.woohoo', 0.8, 0.03)
        break
      case 'bike.strain':
        this.react('voice.effort', 0.58)
        break
      case 'portal.gold':
        this.react('voice.yippee', 0.68, 0.11)
        break
      case 'crash.helmet':
        this.react('voice.dizzy', 0.7, 0.21, true)
        break
      case 'crash.fall':
        this.react('voice.panic', 0.72, 0.045, true)
        break
      case 'crash.flip':
        this.react('voice.aww', 0.77, 0.23, true)
        break
      case 'crash.disaster':
      case 'crash.faceplant':
        this.react('voice.oof', 0.8, 0.07, true)
        break
    }
  }

  // Sample once per rendered frame. The simulation itself emits contact and objective edges.
  follow(ride: Ride | undefined, idle: MusicState) {
    if (!this.rack || !this.audible) {
      this.mix(idle)
      return
    }
    if (!ride || ride.status !== 'riding') {
      this.texture('bike.roll', 0)
      this.texture('bike.wind', 0)
      this.mix(idle)
      return
    }
    const { elapsed, grounded, crank } = ride
    const { angle } = ride.frame
    const v = ride.velocity
    const speed = Math.hypot(v.x, v.y)
    this.texture('bike.roll', grounded ? speed : 0)
    this.texture('bike.wind', Math.min(speed, Math.max(0, speed - 335) * 0.76 + Math.max(0, v.y) * 0.36))
    if (grounded) {
      this.airborneAt = undefined
      const pedal = Math.floor(crank / Math.PI)
      if (pedal !== this.lastPedal && this.lastPedal >= 0 && speed > 38) this.play('bike.pedal')
      this.lastPedal = pedal
      if (Math.sin(angle) < -0.26 && v.y < -15 && elapsed >= this.nextStrain) {
        this.nextStrain = elapsed + 1.5 + random()
        this.play('bike.strain')
      }
      this.mix('riding')
    } else {
      if (this.airborneAt === undefined) {
        this.airborneAt = elapsed
        this.takeoffAngle = angle
        this.rotated = false
      }
      if (elapsed - this.airborneAt > 0.085) {
        if (this.state !== 'airborne') this.play('bike.takeoff')
        this.mix('airborne')
        if (!this.rotated && Math.abs(angle - this.takeoffAngle) > 1.12) {
          this.rotated = true
          this.play('bike.rotate')
        }
      }
    }
  }
}
