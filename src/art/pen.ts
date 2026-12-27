import { ink } from '../core/config'
import type { Point } from '../core/math'
export type Pen = CanvasRenderingContext2D
export function line(ctx: Pen, coords: number[], width = 2, color = ink) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(coords[0], coords[1])
  for (let i = 2; i < coords.length; i += 2) ctx.lineTo(coords[i], coords[i + 1])
  ctx.stroke()
}
export function path(ctx: Pen, points: Point[], width: number, color = ink) {
  if (!points.length) return
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y)
  ctx.stroke()
}
export function oval(
  ctx: Pen,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string,
  width = 0,
  color = ink,
) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (width) {
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke()
  }
}
export function shape(ctx: Pen, svg: string, fill: string, width = 0, color = ink) {
  const path = new Path2D(svg)
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill(path)
  }
  if (width) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke(path)
  }
}
export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
