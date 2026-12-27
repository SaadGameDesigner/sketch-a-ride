export type Point = { x: number; y: number }
export type Transform = Point & { angle: number }
export const point = (x: number, y: number): Point => ({ x, y })
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
export const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const between = (a: Point, b: Point, t: number) => point(mix(a.x, b.x, t), mix(a.y, b.y, t))
export function transform(p: Point, frame: Transform) {
  const c = Math.cos(frame.angle),
    s = Math.sin(frame.angle)
  return point(frame.x + p.x * c - p.y * s, frame.y + p.x * s + p.y * c)
}
export function segmentDistance(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x,
    dy = b.y - a.y
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)
  return distance(p, between(a, b, clamp(t, 0, 1)))
}
