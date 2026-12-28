import { ink, paper, WIDTH, HEIGHT } from '../core/config'
import type { Game } from '../core/game'
import { clamp, type Point } from '../core/math'
import { topEdge } from '../levels/stone'
import { read } from '../physics/units'
import { line, oval, shape, type Pen } from './pen'

// Keep the tail near the speaker. Reject crowded slots instead of covering the puzzle.
export function bubbleSlot(g: Game, width: number, won: boolean) {
  const { level, book } = g
  const anchor = won ? level.goal : level.spawn
  const slots = [0, width * 0.36, -width * 0.36]
  for (const offset of slots) {
    const x = anchor.x + (won ? -14 : 4)
    const left = clamp(x + offset - width / 2, 12, WIDTH - width - 12)
    const y = anchor.y - (won ? 103 : 110) + (offset ? 16 : 0)
    if (y - 52 < 94 || y > HEIGHT - 104 || Math.abs(left + width / 2 - x) > width / 2 + 8) continue
    const near = (q: Point, rx: number, ry = rx) =>
      q.x + rx > left && q.x - rx < left + width && q.y + ry > y - 52 && q.y - ry < y
    if (g.hover && near(g.hover, 25)) continue
    if (level.markers.some((m) => near(m, 14)) || (level.coin && near(level.coin, 37))) continue
    if (
      [level.start, level.goal, ...(level.objectives?.checkpoints ?? [])].some((portal) =>
        near(portal, portal.rx + 12, portal.ry + 26),
      )
    )
      continue
    const crosses = (points: Point[], margin: number) =>
      points.some((a, i) => {
        if (!i) return false
        const b = points[i - 1]
        return (
          Math.max(a.x, b.x) >= left - margin &&
          Math.min(a.x, b.x) <= left + width + margin &&
          Math.max(a.y, b.y) >= y - 52 - margin &&
          Math.min(a.y, b.y) <= y + margin
        )
      })
    if (book.roads.some((road) => crosses(road, 8))) continue
    // Include the space occupied by JUMP labels and contact badges.
    if (
      level.platforms.some((block) => crosses(topEdge(block), Math.max(32, block.height))) ||
      level.meshes.some((mesh) => crosses(mesh.top, 32) || crosses(mesh.bottom, 12))
    )
      continue
    return { left, tip: clamp(x, left + 16, left + width - 16), y }
  }
}

export function impactArt(c: Pen, g: Game) {
  const ride = g.ride!
  const { kind, age } = g.reactions
  if (!kind || !ride.limbs.length) return
  const head = read(ride.limbs[1].body)
  if (kind === 'helmet' && age > 0.075) {
    c.save()
    c.globalAlpha *= clamp((1 - age) * 6, 0, 1)
    const a = (age - 0.075) * 10
    for (const side of [-1, 1]) {
      c.save()
      c.translate(head.x + side * Math.cos(a) * 19, head.y - 21 + side * Math.sin(a) * 5)
      c.rotate(a * 0.53)
      shape(c, 'M0 -6 L1.9 -2 L6 -1 L3 1.4 L3.5 5 L0 3 L-4 5 L-3 1 L-6 -1 L-2 -2Z', '#ffcb44', 1.35)
      c.restore()
    }
    c.restore()
  }
  if ((kind === 'wheel' && age > 0.64) || (kind === 'flip' && age > 0.13 && age < 0.37)) {
    // The late bell or flop, never a second audio dispatch.
    const k = kind === 'wheel' ? age - 0.64 : age - 0.13
    c.save()
    c.globalAlpha *= clamp(1 - k * 4, 0, 1)
    for (const side of [-1, 1]) {
      line(c, [head.x + side * 13, head.y - 13, head.x + side * 19, head.y - 21], 2.3, '#e99814')
      line(c, [head.x + side * 17, head.y - 7, head.x + side * 23, head.y - 10], 1.7, ink)
    }
    c.restore()
  }
  if (!ride.contactPoint || age > 0.46) return
  const cloud = kind === 'disaster'
  const puff = kind === 'wheel'
  if (!puff && !cloud && kind !== 'helmet') return
  c.save()
  c.translate(ride.contactPoint.x, ride.contactPoint.y)
  const k = clamp(age / (cloud ? 0.46 : 0.28), 0, 1)
  c.globalAlpha *= 1 - k * k
  if (puff || cloud) {
    const size = cloud ? 0.46 + 1.32 * k : 0.25 + 0.6 * k
    c.scale(size, size)
    shape(
      c,
      'M-20 0 Q-28 -12 -13 -15 C-11 -25 3 -24 6 -16 Q20 -21 22 -7 Q36 2 19 9 Q13 21 3 14 Q-12 24 -17 10 Q-32 9 -20 0Z',
      paper,
      1.6,
    )
    shape(c, 'M-14 -6 Q-10 -13 -4 -10 M10 7 Q18 7 17 0', '', 1.4)
  }
  for (let i = 0; i < 8; i++) {
    const a = 2.4 * i
    const d = (kind === 'helmet' ? 9 : 20) + k * (13 + i)
    oval(c, Math.cos(a) * d, Math.sin(a) * d + 10 * k * k, 1.5 + (i % 3), 1.5 + (i % 2), ink)
  }
  c.restore()
}

export function stuntAccent(c: Pen, g: Game) {
  const ride = g.ride!
  if (!ride.stunt?.text.endsWith('FLIP!')) return
  const age = ride.elapsed - ride.stunt.at
  if (age > 0.32) return
  c.save()
  c.globalAlpha *= 1 - age / 0.32
  c.translate(ride.frame.x, ride.frame.y)
  c.rotate(ride.frame.angle)
  for (const side of [-1, 1]) {
    const x = side * (58 + age * 36)
    line(c, [x, -3, x + side * 12, -9], 2.2)
    line(c, [x, 6, x + side * 18, 8], 2.1, '#ec9b16')
  }
  c.restore()
}
