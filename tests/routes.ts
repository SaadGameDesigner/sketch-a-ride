import { migrated as one } from '../src/levels/catalog'
import { Notebook } from '../src/drawing/roads'
import { point as p, type Point } from '../src/core/math'
export const [a, b, c, d, e, f] = one.markers
export const gaps = [
  [a, b],
  [c, d],
  [e, f],
]
export const curved = [
  [a, p(304, 409), p(385, 389), p(425, 381), b],
  [c, p(606, 384), p(684, 420), p(718, 430), d],
  [e, p(895, 429), p(974, 396), p(1006, 386), f],
]
export const continuous = [one.markers]
export const under = (depth: number) => [
  [
    a,
    p(320, depth - 55),
    p(380, depth - 18),
    p(443, depth),
    p(575, depth),
    p(630, depth - 16),
    p(700, 460),
    d,
  ],
  [e, f],
]
// Trace the shape of the pasted completed example, with variable valley depth.
function curve(from: Point, handleA: Point, handleB: Point, to: Point) {
  return Array.from({ length: 13 }, (_, i) => {
    const t = (i + 1) / 13,
      s = 1 - t
    const axis = (key: 'x' | 'y') =>
      s * s * s * from[key] +
      3 * s * s * t * handleA[key] +
      3 * s * t * t * handleB[key] +
      t * t * t * to[key]
    return p(axis('x'), axis('y'))
  })
}
export function valley(height: number) {
  const bottom = p(508, height),
    shoulder = p(343, height - 29),
    bend = p(930, 430)
  return [
    [
      a,
      ...curve(a, p(296, 438), p(300, height - 41), shoulder),
      ...curve(shoulder, p(407, height - 10), p(445, height), bottom),
      ...curve(bottom, p(607, height + 1), p(649, 451), d),
    ],
    [e, ...curve(e, p(882, 435), p(901, 438), bend), ...curve(bend, p(970, 419), p(985, 392), f)],
  ]
}
export const ramp = [[a, p(320, 412), p(350, 400), p(374, 376), p(392, 334)]]
export const partial = [[a, p(351, 410)]]
export const disconnected = [
  [a, p(281, 414)],
  [p(480, 580), p(548, 580)],
]
export function draw(routes: Point[][]) {
  const book = new Notebook(one.markers)
  for (const route of routes) {
    book.begin(route[0])
    for (const q of route.slice(1)) book.move(q)
    book.finish()
  }
  return book
}
