import { between, distance, point, segmentDistance, type Point } from '../core/math'
import { tuning } from '../core/config'

export type Road = Point[]

export function inkUsed(roads: Road[]) {
  let length = 0
  for (const road of roads)
    for (let i = 1; i < road.length; i++) length += distance(road[i-1], road[i])
  return length
}

// Clip only the new ink, including a partial final segment. Never move a pin
// or discard previous strokes when a snapped section exceeds the allowance.
function fit(sections: Road[], left: number) {
  if (!Number.isFinite(left)) return sections
  const result: Road[] = []
  for (const section of sections) {
    const road = [section[0]]
    for (const q of section.slice(1)) {
      const a = road.at(-1)!
      const length = distance(a, q)
      if (length > left) {
        if (left > 0.3) road.push(between(a, q, left / length))
        if (road.length > 1) result.push(road)
        return result
      }
      road.push(q)
      left -= length
    }
    if (road.length > 1) result.push(road)
  }
  return result
}

// Pinned endpoints stay exact. All other samples get a short symmetric filter.
// Both the renderer and the physics chain consume the resulting polyline.
function smooth(points: Road) {
  const result = [points[0]]
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[Math.max(0, i - 2)],
      b = points[i],
      c = points[Math.min(i + 2, points.length - 1)]
    const p = between(b, between(a, c, 0.5), 0.55)
    if (distance(p, result.at(-1)!) >= 2.8) result.push(p)
  }
  const end = points.at(-1)!
  if (result.length > 1 && distance(end, result.at(-1)!) < 2) result.pop()
  if (distance(end, result.at(-1)!) > 1) result.push(end)
  // Collapse near-collinear runs with bounded lookahead, even on very long strokes.
  const compact = [result[0]]
  for (let i = 0; i < result.length - 1;) {
    let end = i + 1
    outer: while (end + 1 < result.length && end - i < 32) {
      for (let j = i + 1; j <= end; j++) {
        if (segmentDistance(result[j], result[i], result[end + 1]) > 0.32) break outer
      }
      end++
    }
    compact.push(result[end])
    i = end
  }
  return compact
}

export class Notebook {
  roads: Road[] = []
  selected = -1
  private history: Road[][] = []
  private raw: Road = []
  private tail?: Point
  private origin?: Point
  private lastPin?: Point
  private snap = true
  private radius = tuning.snap
  constructor(readonly markers: Point[], public limit = Infinity) {}

  // A winning boosted sketch may still be replayed in full. Returning to
  // editing restores the base allowance, including every undo snapshot.
  expire(limit: number) {
    this.limit = limit
    const within = (roads: Road[]) => inkUsed(roads) > limit ? fit(roads, limit) : roads
    this.roads = within(this.roads)
    this.history = this.history.map(within)
  }

  get remaining() {
    return Number.isFinite(this.limit) ? Math.max(0, this.limit - inkUsed(this.roads)) : Infinity
  }

  get canUndo() {
    return this.history.length > 0
  }
  get drawing() {
    return !!this.origin
  }
  get preview() {
    return this.tail ? fit([[...this.raw, this.tail]], this.remaining)[0] ?? [] : []
  }
  nearby(p: Point, radius = tuning.snap) {
    return this.markers.find((m) => distance(m, p) <= radius)
  }
  begin(p: Point, snap = true, radius = tuning.snap) {
    this.origin = this.tail = p
    this.snap = snap
    this.radius = radius
    this.lastPin = snap ? this.nearby(p, radius) : undefined
    this.raw = [this.lastPin ?? p]
  }
  move(p: Point) {
    if (!this.origin) return false
    this.tail = p
    let pinned = false
    const a = this.raw.at(-1)!
    const length = distance(a, p)
    const n = Math.floor(length / tuning.spacing)
    for (let i = 1; i <= n; i++) {
      const q = between(a, p, (i * tuning.spacing) / length)
      // Only a close pass through the marker counts as an interior connection.
      if (this.lastPin && distance(q, this.lastPin) < 9) continue
      this.lastPin = undefined
      const m = this.snap && this.nearby(q, 5)
      if (m) {
        pinned = true
        this.lastPin = m
        this.raw.push(m)
      } else this.raw.push(q)
    }
    return pinned
  }
  finish(p = this.tail) {
    if (!p || !this.origin) return
    this.move(p)
    if (this.raw.length < 3 && distance(this.origin, p) < 5) {
      this.select(p)
    } else {
      const end = this.snap && this.nearby(p, this.radius)
      if (end) {
        while (this.raw.length > 1 && distance(this.raw.at(-1)!, end) < this.radius) this.raw.pop()
      }
      this.raw.push(end || point(p.x, p.y))
      const sections: Road[] = []
      let from = 0
      for (let i = 1; i < this.raw.length; i++) {
        if (i < this.raw.length - 1 && !this.markers.includes(this.raw[i])) continue
        const segment = smooth(this.raw.slice(from, i + 1))
        if (segment.length > 1) sections.push(segment)
        from = i
      }
      const added = fit(sections, this.remaining)
      if (added.length) this.commit([...this.roads, ...added])
    }
    this.cancel()
  }
  cancel() {
    this.origin = this.tail = this.lastPin = undefined
    this.raw = []
  }
  select(p: Point) {
    let best = 12
    this.selected = -1
    this.roads.forEach((s, i) => {
      for (let j = 1; j < s.length; j++) {
        const d = segmentDistance(p, s[j - 1], s[j])
        if (d < best) {
          best = d
          this.selected = i
        }
      }
    })
  }
  private commit(roads: Road[]) {
    this.history.push(this.roads)
    if (this.history.length > 64) this.history.shift()
    this.roads = roads
    this.selected = -1
  }
  erase() {
    if (this.selected >= 0) this.commit(this.roads.filter((_, i) => i !== this.selected))
  }
  clear() {
    if (this.roads.length) this.commit([])
  }
  undo() {
    this.roads = this.history.pop() ?? this.roads
    this.selected = -1
  }
}
