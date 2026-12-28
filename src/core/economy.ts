import rules from './economy.json'
import { red, ink } from './config'
import type { Level } from '../levels/level'

export { rules }
export const saveKey = 'sketch-a-ride:progress'
export type Store = Pick<Storage, 'getItem' | 'setItem'>
export const parts = ['scarf', 'helmet', 'bike'] as const
export type Part = (typeof parts)[number]
export type Look = Record<Part, number>
export const original: Look = { scarf: 0, helmet: 0, bike: 0 }
export const palette = (part: Part, index: number) =>
  rules.colors[part].colors[index - 1]?.hex ?? (part === 'helmet' ? ink : red)

type Save = {
  version: 2
  completed: string[]
  current: string
  wallet: number
  collected: string[]
  flips: string[]
  boosts: Record<string, number>
  owned: string[]
  equipped: Look
}
export type Earnings = { clear: number; coin: number; flip: number; total: number }
export const emptyReward = (): Earnings => ({ clear: 0, coin: 0, flip: 0, total: 0 })
const item = (part: Part, i: number) => part + ':' + i
const validColor = (part: Part, i: number) =>
  Number.isInteger(i) && i >= 0 && i <= rules.colors[part].colors.length
const reward = rules.rewards

export function localStore() {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

// One atomic save per transaction. Completion is also the first-clear receipt.
export class Progression {
  private state: Save
  private source: string | null = null
  private dirty = false
  constructor(
    private readonly levels: readonly Level[],
    private readonly store?: Store,
  ) {
    this.state = this.blank()
    this.refresh()
  }
  private blank(): Save {
    return {
      version: 2,
      completed: [],
      current: this.levels[0].id,
      wallet: rules.startingWallet,
      collected: [],
      flips: [],
      boosts: {},
      owned: [],
      equipped: { ...original },
    }
  }
  private resume(save: Save) {
    return this.levels[Math.min(save.completed.length, this.levels.length - 1)]
  }
  // Validate known IDs and the consecutive completion prefix. A version 1
  // save gets its historical first clears once, leaving both bonuses open.
  private decode(raw: string | null) {
    const s = this.blank()
    if (!raw) return s
    let data
    try {
      data = JSON.parse(raw)
    } catch {
      return s
    }
    if (data?.version > 2) throw new Error('Newer save format')
    if (![1, 2].includes(data?.version) || !Array.isArray(data.completed)) return s
    for (const l of this.levels) {
      if (!data.completed.includes(l.id)) break
      s.completed.push(l.id)
    }
    s.current = this.resume(s).id
    const clears = s.completed.length * reward.firstClear
    if (data.version === 1) {
      s.wallet = clears
      return s
    }
    for (const name of ['collected', 'flips'] as const) {
      if (Array.isArray(data[name])) s[name] = s.completed.filter((id) => data[name].includes(id))
    }
    for (const { id, inkLimit } of this.levels) {
      const tier = data.boosts?.[id]
      if (inkLimit && (s.completed.includes(id) || s.current === id) && [25, 50].includes(tier))
        s.boosts[id] = tier
    }
    for (const part of parts) {
      rules.colors[part].colors.forEach((_, i) => {
        const id = item(part, i + 1)
        if (Array.isArray(data.owned) && data.owned.includes(id)) s.owned.push(id)
      })
      const selected = data.equipped?.[part]
      if (validColor(part, selected) && s.owned.includes(item(part, selected)))
        s.equipped[part] = selected
    }
    const earned =
      clears +
      s.collected.length * reward.pickupOnSuccessfulFinish +
      s.flips.length * reward.firstSafeFlipOnSuccessfulFinish
    if (Number.isSafeInteger(data.wallet)) s.wallet = Math.max(0, Math.min(earned, data.wallet))
    return s
  }
  refresh() {
    if (!this.store) return false
    try {
      const raw = this.store.getItem(saveKey)
      if (raw === this.source) return true
      const decoded = this.decode(raw)
      this.source = raw
      this.state = decoded
      this.dirty = false
      if (raw && decoded.completed.length && JSON.parse(raw).version === 1) this.persist(decoded)
      return true
    } catch {
      return false
    }
  }
  private persist(s: Save) {
    if (!this.store) return false
    const text = JSON.stringify(s)
    try {
      if (this.store.getItem(saveKey) !== this.source) return false
      this.store.setItem(saveKey, text)
      this.source = text
      this.state = s
      this.dirty = false
      return true
    } catch {
      return false
    }
  }
  get latest() {
    return this.resume(this.state)
  }
  get wallet() {
    return this.state.wallet
  }
  get completedCount() {
    return this.state.completed.length
  }
  get flipCount() {
    return this.state.flips.length
  }
  get count() {
    return this.state.collected.length
  }
  get equipped() {
    return { ...this.state.equipped }
  }
  get unsaved() {
    return this.dirty
  }
  done(id: string) {
    return this.state.completed.includes(id)
  }
  unlocked(id: string) {
    return this.done(id) || id === this.latest.id
  }
  collected(id: string) {
    return this.state.collected.includes(id)
  }
  owns(part: Part, i: number) {
    return i === 0 || this.state.owned.includes(item(part, i))
  }
  tier(id: string) {
    return this.state.boosts[id] ?? 0
  }
  capacity(level: Level) {
    return (level.inkLimit ?? Infinity) * (1 + this.tier(level.id) / 100)
  }
  quoteInk(id: string, to: number) {
    return rules.ink.offers.find((o) => o.fromPercent === this.tier(id) && o.toPercent === to)?.cost
  }
  complete(id: string, pickup = false, flip = false) {
    this.refresh()
    const gain = emptyReward()
    if (!this.unlocked(id)) return gain
    const s = structuredClone(this.state)
    if (!this.done(id)) {
      s.completed.push(id)
      s.current = this.resume(s).id
      gain.clear = reward.firstClear
    }
    if (pickup && !this.collected(id)) {
      s.collected.push(id)
      gain.coin = reward.pickupOnSuccessfulFinish
    }
    if (flip && !s.flips.includes(id)) {
      s.flips.push(id)
      gain.flip = reward.firstSafeFlipOnSuccessfulFinish
    }
    gain.total = gain.clear + gain.coin + gain.flip
    if (!gain.total && !s.boosts[id] && !this.dirty) return gain
    s.wallet += gain.total
    delete s.boosts[id]
    // With storage blocked, keep the session playable. Purchases never use
    // this fallback and are applied only after the durable write succeeds.
    if (!this.persist(s)) {
      this.state = s
      this.dirty = true
    }
    return gain
  }
  private purchase(price: number, apply: (s: Save) => void) {
    if (price > this.wallet) return false
    const s = structuredClone(this.state)
    s.wallet -= price
    apply(s)
    return this.persist(s)
  }
  buyInk(id: string, to: number, quoted: number, balance = this.wallet) {
    if (!this.refresh() || balance !== this.wallet || !this.unlocked(id)) return false
    const price = this.quoteInk(id, to)
    if (price === undefined || price !== quoted || !this.levels.find((l) => l.id === id)?.inkLimit)
      return false
    return this.purchase(price, (s) => {
      s.boosts[id] = to
    })
  }
  equip(part: Part, i: number, quoted: number, balance = this.wallet) {
    if (!this.refresh() || balance !== this.wallet || !parts.includes(part) || !validColor(part, i))
      return false
    const price = this.owns(part, i) ? 0 : rules.colors[part].costPerColor
    if (price !== quoted || this.state.equipped[part] === i) return false
    return this.purchase(price, (s) => {
      if (price) s.owned.push(item(part, i))
      s.equipped[part] = i
    })
  }
}
