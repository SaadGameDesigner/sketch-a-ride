import { Vec2, type Body } from 'planck'
import { tuning } from '../core/config'
import type { Point, Transform } from '../core/math'
export const scale = tuning.ppm
export const m = (v: number) => v / scale
export const vec = (x: number, y: number) => new Vec2(m(x), m(y))
export const meters = (p: Point) => vec(p.x, p.y)
export const pixels = (p: Point) => ({ x: p.x * scale, y: p.y * scale })
export const read = (b: Body): Transform => ({ ...pixels(b.getPosition()), angle: b.getAngle() })
