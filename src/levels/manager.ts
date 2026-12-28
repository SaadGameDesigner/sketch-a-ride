import { Game } from '../core/game'
import type { Sound } from '../audio/sound'
import type { Level } from './level'

import { Progression, emptyReward, localStore, type Store } from '../core/economy'
export { Progression }

export class LevelManager {
  readonly progress: Progression
  readonly preview: boolean
  game: Game
  earned = emptyReward()
  receiptBalance = 0
  constructor(
    readonly levels: readonly Level[],
    private readonly audio: Pick<Sound, 'play'>,
    preview?: Level,
    store?: Store,
  ) {
    if (!levels.length) throw new Error('No playable levels')
    this.preview = !!preview
    this.progress = new Progression(levels, this.preview ? undefined : (store ?? localStore()))
    this.game = this.create(preview ?? this.progress.latest)
  }
  private create(level: Level) {
    const game = new Game(level, this.audio)
    game.coinBanked = this.progress.collected(level.id)
    game.book.limit = this.progress.capacity(level)
    return game
  }
  get current() {
    return this.game.level
  }
  get next() {
    if (this.preview || !this.progress.done(this.current.id)) return undefined
    return this.levels.find((level) => level.number === this.current.number + 1)
  }
  step() {
    const wasRiding = this.game.ride?.status === 'riding'
    this.game.step()
    const ride = this.game.ride
    if (wasRiding && ride?.status === 'victory') {
      this.earned = emptyReward()
      this.receiptBalance = this.progress.wallet
      if (this.preview || this.game.viewOnly) return
      this.earned = this.progress.complete(this.current.id, ride.pickedAt !== undefined, ride.safeFlip)
      this.receiptBalance = this.progress.wallet
      if (this.earned.total && !this.progress.unsaved) this.audio.play('wallet.payout')
      this.game.coinBanked = this.progress.collected(this.current.id)
      this.game.expireBoost()
    }
  }
  load(id: string) {
    if (id === this.current.id) return this.restart()
    const level = this.levels.find((item) => item.id === id)
    if (!level || (!this.preview && !this.progress.unlocked(id))) return false
    return this.replace(level)
  }
  restart() {
    return this.replace(this.current)
  }
  advance() {
    return this.next ? this.load(this.next.id) : false
  }
  private replace(level: Level) {
    this.game.edit(true)
    // A new game owns a fresh notebook, undo stack, portal clock, scarf and effects.
    this.earned = emptyReward()
    this.game = this.create(level)
    return true
  }
}
