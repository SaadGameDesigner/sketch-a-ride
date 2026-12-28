import type { Fixture } from 'planck'
import { between, clamp, distance, type Point } from '../core/math'
import { pixels } from '../physics/units'
import type { Road } from './roads'

type Touch = { position: number; at: number }
export type Mark = { from: Point; to: Point; at: number }

// Record only upper tire contacts with actual ink, including the child index
// of a long chain. A takeoff can skip even a section of the same straight edge.
export class WheelTrace {
  private readonly chains = new Map<Fixture, Road>()
  private readonly touches = new Map<Fixture, Map<number, Touch[]>>()
  private painted?: Mark[]

  register(fixture: Fixture, road: Road) {
    this.chains.set(fixture, road)
    this.touches.set(fixture, new Map())
  }

  contact(fixture: Fixture, child: number, world: Point, at: number) {
    const road = this.chains.get(fixture)
    if (!road) return
    const a = road[child],
      b = road[child + 1]
    if (!a || !b) return
    const sections = this.touches.get(fixture)!
    let samples = sections.get(child)
    if (!samples) {
      samples = []
      sections.set(child, samples)
    }
    const q = pixels(world)
    const dx = b.x - a.x,
      dy = b.y - a.y
    const position = clamp(((q.x - a.x) * dx + (q.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1)
    samples.push({ position, at })
  }

  // Only a victory requests this cached outline. Leave uncontacted spans dark.
  get strokes() {
    if (this.painted) return this.painted
    const marks: Mark[] = []
    for (const [fixture, sections] of this.touches)
      for (const [child, samples] of sections) {
        const road = this.chains.get(fixture)!
        const start = road[child],
          end = road[child + 1]
        samples.sort((a, b) => a.position - b.position)
        const length = distance(start, end) || 1
        let i = 0
        while (i < samples.length) {
          const first = samples[i++]
          let last = first.position,
            at = first.at
          while (i < samples.length && (samples[i].position - last) * length < 8) {
            const next = samples[i++]
            at = Math.min(at, next.at)
            last = next.position
          }
          // A stroke may have been drawn backwards. Sweep in contact order.
          const a = between(start, end, Math.max(0, first.position - 3 / length))
          const b = between(start, end, Math.min(1, last + 3 / length))
          const reverse = first.at > samples[i - 1].at
          marks.push({ from: reverse ? b : a, to: reverse ? a : b, at })
        }
      }
    this.painted = marks.sort((a, b) => a.at - b.at)
    return this.painted
  }
}
