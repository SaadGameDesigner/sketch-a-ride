import { between, distance, point, transform, type Point } from '../core/math'
import type { Platform } from './level'

export type CurvedBrick = {
  id: string
  start: Point
  control: Point
  end: Point
  thickness: number
  optional: boolean
}

// Build one mesh per level load. Both faces follow the same parameter samples.
// A maximum 7 px chord and 0.06 px quadratic sag keep the wheel track smooth.
export function sampleBrick({ id, start, control, end, thickness }: CurvedBrick) {
  const a = point(control.x - start.x, control.y - start.y)
  const b = point(end.x - control.x, end.y - control.y)
  const bend = distance(a, b)
  const count = Math.max(
    4,
    Math.ceil(
      Math.max(
        (2 * Math.max(distance(start, control), distance(control, end))) / 7,
        Math.sqrt(bend / 0.24),
      ),
    ),
  )
  const top: Point[] = []
  const bottom: Point[] = []
  for (let i = 0; i <= count; i++) {
    const t = i / count
    const q =
      i === 0
        ? start
        : i === count
          ? end
          : between(between(start, control, t), between(control, end, t), t)
    const v = between(a, b, t)
    const k = thickness / Math.hypot(v.x, v.y)
    // The positive-Y normal keeps the lower edge at constant physical depth.
    const underside = point(q.x - v.y * k, q.y + v.x * k)
    if (
      i &&
      (underside.x <= bottom[i - 1].x ||
        distance(q, top[i - 1]) < 0.5 ||
        distance(underside, bottom[i - 1]) < 0.5)
    )
      throw new Error('Folded or degenerate curved brick: ' + id)
    top.push(q)
    bottom.push(underside)
  }
  return { id, top, bottom, outline: [...top, ...bottom.slice().reverse()] }
}
export type BrickMesh = ReturnType<typeof sampleBrick>

export const center = (r: { x: number; y: number; width: number; height: number }) =>
  point(r.x + r.width / 2, r.y + r.height / 2)

// Same center and rotation as the canvas transform and Planck box.
export function topEdge(block: Platform) {
  const pivot = { ...center(block), angle: block.angle }
  return [-1, 1].map((sign) => transform(point((sign * block.width) / 2, -block.height / 2), pivot))
}

// The stepped edges of the masonry are shared by the painting and fixtures.
export function courses(platform: Platform) {
  const { x, y, width, height, wall } = platform
  if (!wall) return [platform]
  const rows = []
  const steps =
    wall === 'left' ? [0, 6, 35, 20, 35, 34, 48, 48, 62, 61] : [0, 7, 23, 18, 33, 29, 45, 40, 55, 51]
  for (let i = 0, dy = 0; dy < height; i++) {
    const h = Math.min(height - dy, i === 0 ? 22 : 39)
    const inset = steps[i % steps.length]
    rows.push({ x: x + (wall === 'right' ? inset : 0), y: y + dy, width: width - inset, height: h })
    dy += h
  }
  return rows
}
