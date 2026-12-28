import { Notebook } from '../drawing/roads'
import { Ride } from '../physics/ride'
import type { Level } from '../levels/level'
import { Scarf } from '../character/pose'
import { Dialogue, Reactions } from '../character/reactions'
import { tuning, passage } from './config'
import type { Point } from './math'
import type { Sound } from '../audio/sound'
import { crashCue } from '../audio/effects'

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
  coinBanked = false
  private expired = false
  viewOnly = false
  wins = 0
  failures = 0
  reducedMotion = false
  wonAt = 0
  landedAt = -1
  reactions = new Reactions()
  lossLine = ''
  private readonly dialogue = new Dialogue()
  private streak = 0
  private nextComment = 0
  constructor(
    readonly level: Level,
    readonly audio: Pick<Sound, 'play'>,
  ) {
    this.book = new Notebook(level.markers, level.inkLimit)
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
    if (this.ride?.status === 'crashed' || this.ride?.status === 'missed') return 'loss'
    if (this.exit === 1) return 'win'
    return undefined
  }
  get exit() {
    if (this.reducedMotion && this.ride?.status === 'victory') return 1
    return this.ride?.status === 'victory'
      ? Math.min(1, (this.time - this.wonAt) / passage.exitSeconds)
      : 0
  }
  begin(p: Point, magnet: boolean, radius: number) {
    if (!this.canDraw) return
    this.speech = ''
    this.book.begin(p, magnet, radius)
  }
  cleared() {
    this.reactions.clear()
    if (this.reactions.gesture === 'scratch' && this.time >= this.nextComment) {
      this.speech = this.dialogue.scratch()
      this.speechUntil = this.time + 2.1
      this.nextComment = this.time + 5
    }
  }
  clearReactions() {
    this.reactions = new Reactions()
    this.speechUntil = 0
    if (!this.ride || this.ride.status === 'riding' || this.ride.status === 'crashing') this.speech = ''
  }
  private encourage() {
    if (this.streak % 3 !== 0 || !this.streak) return
    this.reactions.signal('thumb')
    if (this.time >= this.nextComment) {
      this.speech = this.dialogue.retry([], this.streak)
      this.speechUntil = this.time + 2.4
      this.nextComment = this.time + 5
    }
  }
  edit(returning = false) {
    const failed = !!this.ride?.reason
    if (!returning && this.expired) {
      this.book.expire(this.level.inkLimit!)
      this.expired = false
      this.viewOnly = false
    }
    this.ride?.dispose()
    this.ride = undefined
    this.book.selected = -1
    this.book.cancel()
    this.landedAt = -1
    this.scarf = new Scarf()
    this.returnMode = undefined
    this.enteredAt = undefined
    this.clearReactions()
    this.lossLine = ''
    if (!returning && failed) this.encourage()
    if (!returning && failed && this.streak === 1 && this.time >= this.nextComment) {
      this.speech = this.dialogue.retry(this.level.dialogue.fail, this.streak)
      this.speechUntil = this.time + 2.6
      this.nextComment = this.time + 5
      this.audio.play('voice.aww')
    }
  }
  // A single start path. The notebook is never queried for route validity.
  start() {
    if (this.returnMode || this.state === 'riding') return
    const returning = !!this.ride
    const retry = !!this.ride?.reason || this.ride?.status === 'missed'
    this.book.finish()
    this.edit(returning)
    this.hover = undefined
    if (returning) {
      this.returnMode = retry ? 'retry' : 'replay'
      this.entryDuration = retry ? passage.retrySeconds : passage.entrySeconds
      this.enteredAt = this.time
      this.audio.play(retry ? 'portal.retry' : 'portal.blue')
    } else {
      this.launch()
    }
  }
  private launch() {
    this.viewOnly = this.expired
    const level = this.coinBanked || this.viewOnly || this.level.inkLimit !== undefined ?
      { ...this.level, coin: this.coinBanked || this.viewOnly ? undefined : this.level.coin, inkLimit: this.book.limit } : this.level
    this.ride = new Ride(level, this.book.roads)
    this.reactions.face = 'grin'
    this.audio.play('bike.bell')
  }
  expireBoost() {
    if (this.level.inkLimit && this.book.limit > this.level.inkLimit) this.expired = true
  }
  step() {
    this.time += tuning.step
    const ride = this.ride
    if (!ride) {
      this.scarf.tick({ x: this.entry < 1 ? 225 * Math.sin(this.entry * Math.PI) : 0, y: 0 })
      if (this.entry === 1)
        this.reactions.idle(this.level.spawn, this.book.drawing ? this.hover : undefined, this.time)
      if (this.returnMode && this.entry === 1) {
        const replay = this.returnMode === 'replay'
        this.returnMode = undefined
        // Retry leaves the rider at the start with the editable sketch.
        if (replay) this.launch()
        else this.encourage()
      }
      return
    }
    const before = ride.status
    const gates = ride.objectives.active.size
    const pickup = ride.pickedAt
    const stunt = ride.stunt
    ride.step()
    if (ride.status === 'riding') this.reactions.riding(ride)
    if (before === 'crashing' && this.reactions.kind) this.reactions.tumbling(ride.crashTime)
    if (pickup === undefined && ride.pickedAt !== undefined && ride.status !== 'missed')
      this.audio.play('wallet.pickup')
    if (ride.objectives.active.size > gates) this.audio.play('portal.violet')
    if (
      ride.status !== 'crashed' && ride.status !== 'missed' &&
      this.exit < 1 &&
      (!ride.reason || ride.crashTime >= tuning.crashPause)
    ) {
      this.scarf.tick(ride.scarfVelocity, ride.scarfAngle)
    }
    if (ride.status === 'riding') {
      if (ride.stunt && ride.stunt !== stunt) this.audio.play('bike.stunt')
      if (ride.landing) {
        this.audio.play(ride.landing > 325 ? 'bike.hardLand' : 'bike.land', Math.min(1,ride.landing/420))
        this.landedAt = this.time
      }
    }
    if (before !== ride.status) {
      if (ride.status === 'missed') {
        this.failures++
        this.streak++
        this.speech = ride.objectives.missing
        this.audio.play('voice.huh')
      }
      if (ride.status === 'crashing') {
        // Select one joke and dispatch exactly one cue on the confirmed crash edge.
        const kind = this.reactions.impact(ride)
        this.audio.play(crashCue(ride, kind))
        this.lossLine = this.dialogue.loss(kind, ++this.streak)
        this.failures++
        this.speech = ''
      }
      if (ride.status === 'victory') {
        this.streak = 0
        this.reactions = new Reactions()
        this.audio.play('portal.gold')
        this.wonAt = this.time
        this.wins++
        this.speech = this.dialogue.win(this.level.dialogue.win)
        this.speechUntil = this.time + 4.5
      }
    }
  }
}
