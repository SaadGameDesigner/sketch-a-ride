import { Game } from '../core/game'
import type { Sound } from '../audio/sound'
import type { Level } from './level'

const key = 'sketch-a-ride:progress'
const version = 1
type Store = Pick<Storage, 'getItem' | 'setItem'>
function localStore() {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

// Only a consecutive prefix of real, available completions can unlock levels.
// Derive the resume point again after catalog changes or a damaged save.
export class Progression {
  private readonly completed = new Set<string>()
  constructor(
    private readonly levels: readonly Level[],
    private readonly store?: Store,
  ) {
    try {
      const data = JSON.parse(store?.getItem(key) ?? 'null')
      if (data?.version !== version || !Array.isArray(data.completed)) return
      for (const level of levels) {
        if (!data.completed.includes(level.id)) break
        this.completed.add(level.id)
      }
    } catch {
      /* A blocked or invalid save starts a local session. */
    }
  }

  get latest() {
    return this.levels[Math.min(this.completed.size, this.levels.length - 1)]
  }
  done(id: string) {
    return this.completed.has(id)
  }
  unlocked(id: string) {
    return this.done(id) || id === this.latest.id
  }
  complete(id: string) {
    if (this.done(id) || id !== this.latest.id) return
    this.completed.add(id)
    try {
      this.store?.setItem(
        key,
        JSON.stringify({ version, completed: [...this.completed], current: this.latest.id }),
      )
    } catch {
      /* Keep playing with in-memory progress. */
    }
  }
}

export class LevelManager {
  readonly progress: Progression
  readonly preview: boolean
  game: Game
  constructor(
    readonly levels: readonly Level[],
    private readonly audio: Pick<Sound, 'play'>,
    preview?: Level,
    store?: Store,
  ) {
    if (!levels.length) throw new Error('No playable levels')
    this.preview = !!preview
    this.progress = new Progression(levels, this.preview ? undefined : (store ?? localStore()))
    this.game = new Game(preview ?? this.progress.latest, audio)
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
    if (!this.preview && wasRiding && this.game.ride?.status === 'victory') {
      this.progress.complete(this.current.id)
    }
  }
  load(id: string) {
    if (id === this.current.id) return this.restart()
    const level = this.levels.find((item) => item.id === id)
    if (!level || !this.progress.unlocked(id)) return false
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
    this.game = new Game(level, this.audio)
    return true
  }
}
