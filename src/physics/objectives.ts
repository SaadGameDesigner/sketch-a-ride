import type { Fixture } from 'planck'
import { segmentDistance, point, distance, type Point } from '../core/math'
import { tuning } from '../core/config'
import { inkUsed, type Road } from '../drawing/roads'
import type { Level, Platform, Portal } from '../levels/level'

const landingTicks = Math.ceil(0.05 / tuning.step)

// Sweep the actual seat between simulation ticks, including a flying finish.
export function enters(a: Point, b: Point, gate: Portal) {
  const unit = (p: Point) => point((p.x - gate.x) / gate.rx, (p.y - gate.y) / gate.ry)
  return segmentDistance(point(0, 0), unit(a), unit(b)) <= 1
}

type Side = 'entry' | 'exit'
type Link = { gate: string; side: Side; pin: Point; first: number; last: number }

// Match only the continuous portion of ink next to a pad's rideable edge.
// The child index matters when a single long stroke loops back past itself.
function links(road: Road, pad: Platform, gate: string) {
  const result: Link[] = []
  for (const side of ['entry', 'exit'] as const) {
    const pin = point(pad.x + (side === 'entry' ? 0 : pad.width), pad.y)
    for (let i = 0; i + 1 < road.length; i++) {
      if (segmentDistance(pin, road[i], road[i + 1]) > 2) continue
      let first = i,
        last = i
      let length = distance(pin, road[i])
      while (first > 0 && length < tuning.base) {
        length += distance(road[first], road[first - 1])
        first--
      }
      length = distance(pin, road[i + 1])
      while (last + 2 < road.length && length < tuning.base) {
        length += distance(road[last + 1], road[last + 2])
        last++
      }
      result.push({ gate, side, pin, first, last })
    }
  }
  return result
}

export class Objectives {
  readonly active = new Map<string, number>()
  readonly touched = new Set<string>()
  readonly landed = new Set<string>()
  private readonly roads = new Map<Road, Link[]>()
  private readonly inkFixtures = new Map<Fixture, Link[]>()
  private readonly entry = new Set<string>()
  private readonly exit = new Set<string>()
  private readonly crossed = new Set<string>()
  private readonly surfaces = new Map<Fixture, { id: string; top: Point[] }>()
  private readonly rules
  private readonly spatialOrder
  private readonly overBudget
  private landing?: string

  constructor(level: Level, roads: Road[]) {
    this.rules = level.objectives ?? {}
    this.spatialOrder = this.rules.checkpoints?.slice().sort((a, b) => a.x - b.x)
    this.overBudget = level.inkLimit !== undefined && inkUsed(roads) > level.inkLimit + 1e-6
    for (const gate of this.rules.checkpoints ?? []) {
      const pad = level.platforms.find((b) => b.id === gate.base)!
      for (const road of roads) {
        const adjacent = links(road, pad, gate.id)
        if (adjacent.length) this.roads.set(road, [...(this.roads.get(road) ?? []), ...adjacent])
      }
    }
  }

  registerRoad(fixture: Fixture, road: Road) {
    const adjacent = this.roads.get(road)
    if (adjacent) this.inkFixtures.set(fixture, adjacent)
  }

  // Called for supporting contacts, including a tire rolling along a single
  // long chain child. A point on the pad itself is not an approach or exit.
  support(fixture: Fixture, child: number, hit: Point) {
    const connections = this.inkFixtures.get(fixture)
    if (!connections) return
    for (const { gate, side, pin, first, last } of connections) {
      if (child < first || child > last || distance(hit, pin) > tuning.base) continue
      if (side === 'entry' && hit.x < pin.x - 1) this.entry.add(gate)
      if (side === 'exit' && hit.x > pin.x + 1) this.exit.add(gate)
    }
  }

  register(fixture: Fixture, id: string, top: Point[]) {
    if (
      this.rules.requiredBricks?.includes(id) ||
      this.rules.jumpTargets?.includes(id) ||
      this.rules.checkpoints?.some((g) => g.base === id)
    )
      this.surfaces.set(fixture, { id, top })
  }

  // Both the contact point and the supporting face normal must match.
  wheel(
    fixture: Fixture,
    hit: Point,
    normal: Point,
    from: number | undefined,
    seconds: number,
    x: number,
  ) {
    const surface = this.surfaces.get(fixture)
    if (!surface) return
    const { id, top } = surface
    const onTop = top.some((b, i) => {
      if (!i) return false
      const a = top[i - 1],
        dx = b.x - a.x,
        dy = b.y - a.y
      return (
        normal.x * dy - normal.y * dx > 0.94 * Math.hypot(dx, dy) && segmentDistance(hit, a, b) < 1.5
      )
    })
    if (!onTop) return
    this.touched.add(id)
    if (
      this.rules.jumpTargets?.includes(id) &&
      from !== undefined &&
      from < top[0].x - 34 &&
      seconds >= 0.1 &&
      x - from >= 38
    )
      this.landing = id
  }

  balance(stableTicks: number) {
    if (this.landing && stableTicks >= landingTicks) {
      this.landed.add(this.landing)
      this.landing = undefined
    }
  }

  private connected(id: string, base: string, connection = 'either') {
    const incoming = this.entry.has(id),
      outgoing = this.exit.has(id)
    if (!this.touched.has(base)) return false
    if (connection === 'both') return incoming && outgoing
    if (connection === 'entry') return incoming
    if (connection === 'exit') return outgoing
    return incoming || outgoing
  }

  traverse(a: Point, b: Point, time: number) {
    const gates = this.spatialOrder
    if (!gates) return
    // Credit an exit only once it has actually supported a tire. Ordered
    // crossings encountered too early are discarded, never banked for later.
    const forward = b.x >= a.x
    for (let i = 0; i < gates.length; i++) {
      const gate = gates[forward ? i : gates.length - 1 - i]
      if (this.active.has(gate.id)) continue
      if (this.rules.ordered && this.rules.checkpoints?.[this.active.size] !== gate) continue
      if (a.x < gate.x !== b.x < gate.x) {
        const y = a.y + ((b.y - a.y) * (gate.x - a.x)) / (b.x - a.x)
        if (Math.abs(y - gate.y) <= gate.ry) this.crossed.add(gate.id)
      }
      if (this.crossed.has(gate.id) && this.connected(gate.id, gate.base, gate.connection))
        this.active.set(gate.id, time)
    }
  }

  get missing() {
    if (this.rules.checkpoints?.some((g) => !this.connected(g.id, g.base, g.connection)))
      return 'Connect the road to each violet pad!'
    if (this.rules.checkpoints?.some((g) => !this.active.has(g.id)))
      return this.rules.ordered ? 'Ride through the portals in order!' : 'Oops! We missed a portal!'
    if (this.rules.requiredBricks?.some((id) => !this.touched.has(id)))
      return 'Ride on every marked brick!'
    if (this.rules.jumpTargets?.some((id) => !this.landed.has(id)))
      return 'Jump onto the marked landing!'
    if (this.overBudget) return 'Try a shorter road!'
    return ''
  }
}
