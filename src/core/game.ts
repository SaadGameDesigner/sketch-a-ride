import { Notebook } from '../drawing/roads'
import { Ride } from '../physics/ride'
import type { Level } from '../levels/level'
import { Scarf } from '../character/pose'
import { tuning, passage } from './config'
import type { Point } from './math'
import type { Sound } from '../audio/sound'

export class Game {
  readonly book: Notebook
  scarf = new Scarf()
  ride?: Ride
  hover?: Point
  time = 0
  private enteredAt: number | undefined = 0
  private returnMode?: 'retry' | 'replay'
  private entryDuration = passage.entrySeconds
  speech = ''
  speechUntil = 0
  wins = 0
  failures = 0
  wonAt = 0
  landedAt = -1
  private nextComment = 0
  constructor(
    readonly level: Level,
    readonly audio: Pick<Sound, 'play'>,
  ) {
    this.book = new Notebook(level.markers)
    this.speech = level.dialogue.intro[Math.floor(Math.random() * level.dialogue.intro.length)]
    this.speechUntil = 5.2
  }
  get canDraw() {
    return !this.ride && !this.returnMode
  }
  get canStop() {
    return this.ride?.status === 'riding' || this.returnMode === 'replay'
  }
  get state() {
    if (this.returnMode) return 'entering' as const
    return (
      this.ride?.status ??
      (this.book.drawing
        ? 'drawing'
        : this.book.selected >= 0
          ? 'editing'
          : this.entry < 1
            ? 'intro'
            : 'ready')
    )
  }
  // A fresh local clock retriggers the portal waves, rider and wheels together.
  get entryAge() {
    if (this.enteredAt === undefined) return Infinity
    // Only the portal artwork runs on the shortened clock.
    return (this.time - this.enteredAt) * (passage.entrySeconds / this.entryDuration)
  }
  get entry() {
    const progress = this.entryAge / passage.entrySeconds
    return progress >= 1 - 1e-10 ? 1 : progress
  }
  get result() {
    if (this.ride?.status === 'crashed') return 'loss'
    if (this.exit === 1) return 'win'
    return undefined
  }
  get exit() {
    return this.ride?.status === 'victory'
      ? Math.min(1, (this.time - this.wonAt) / passage.exitSeconds)
      : 0
  }
  begin(p: Point, magnet: boolean, radius: number) {
    if (!this.canDraw) return
    this.speech = ''
    this.book.begin(p, magnet, radius)
  }
  edit(returning = false) {
    const failed = !!this.ride?.reason
    this.ride?.dispose()
    this.ride = undefined
    this.book.selected = -1
    this.book.cancel()
    this.landedAt = -1
    this.scarf = new Scarf()
    this.returnMode = undefined
    this.enteredAt = undefined
    this.speech = ''
    if (!returning && failed && this.failures % 3 === 1 && this.time >= this.nextComment) {
      this.speech =
        this.level.dialogue.fail[Math.floor(this.failures / 3) % this.level.dialogue.fail.length]
      this.speechUntil = this.time + 2.6
      this.nextComment = this.time + 5
    }
  }
  // A single start path. The notebook is never queried for route validity.
  start() {
    if (this.returnMode || this.state === 'riding') return
    const returning = !!this.ride
    const retry = !!this.ride?.reason
    this.book.finish()
    this.edit(returning)
    this.hover = undefined
    if (returning) {
      this.returnMode = retry ? 'retry' : 'replay'
      this.entryDuration = retry ? passage.retrySeconds : passage.entrySeconds
      this.enteredAt = this.time
      this.audio.play('portal')
    } else {
      this.launch()
    }
  }
  private launch() {
    this.ride = new Ride(this.level, this.book.roads)
  }
  step() {
    this.time += tuning.step
    const ride = this.ride
    if (!ride) {
      this.scarf.tick({ x: this.entry < 1 ? 225 * Math.sin(this.entry * Math.PI) : 0, y: 0 })
      if (this.returnMode && this.entry === 1) {
        const replay = this.returnMode === 'replay'
        this.returnMode = undefined
        // Retry leaves the rider at the start with the editable sketch.
        if (replay) this.launch()
      }
      return
    }
    const before = ride.status
    ride.step()
    if (
      ride.status !== 'crashed' &&
      this.exit < 1 &&
      (!ride.reason || ride.crashTime >= tuning.crashPause)
    ) {
      this.scarf.tick(ride.scarfVelocity, ride.scarfAngle)
    }
    if (ride.status === 'riding') {
      if (ride.grounded) this.audio.play('wheel', ride.velocity.x)
      if (ride.landing) {
        this.audio.play('land')
        this.landedAt = this.time
      }
    }
    if (before !== ride.status) {
      if (ride.status === 'crashing') {
        this.audio.play('bonk')
        this.failures++
        this.speech = ''
      }
      if (ride.status === 'victory') {
        this.audio.play('portal')
        this.audio.play('bell')
        this.wonAt = this.time
        this.speech = this.level.dialogue.win[this.wins++ % this.level.dialogue.win.length]
        this.speechUntil = this.time + 4.5
      }
    }
  }
}
