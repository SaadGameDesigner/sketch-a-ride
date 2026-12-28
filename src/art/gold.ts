import type { Game } from '../core/game'
import { between, clamp, distance } from '../core/math'
import { shape, type Pen } from './pen'

export function goldenSketch(c: Pen, g: Game) {
  const t = g.reducedMotion ? 1 : g.time - g.wonAt
  if (t < 0.3) return
  c.save()
  const fade = clamp((t - 0.61) / 0.26, 0, 1)
  if (fade) {
    c.save()
    c.resetTransform()
    c.fillStyle = 'rgba(12,24,53,' + fade * 0.33 + ')'
    c.fillRect(0, 0, c.canvas.width, c.canvas.height)
    c.restore()
  }
  const marks = g.ride!.trace.strokes
  const progress = clamp((t - 0.3) / 0.35, 0, 1)
  let left = marks.reduce((n, m) => n + distance(m.from, m.to), 0) * progress
  const stars = []
  let nextSpark = 105
  c.beginPath()
  for (const mark of marks) {
    const len = distance(mark.from, mark.to)
    if (left <= 0 || !len) break
    const q = left < len ? between(mark.from, mark.to, left / len) : mark.to
    c.moveTo(mark.from.x, mark.from.y)
    c.lineTo(q.x, q.y)
    while (Math.min(len, left) > nextSpark) {
      stars.push(between(mark.from, mark.to, nextSpark / len))
      nextSpark += 153
    }
    nextSpark -= len
    left -= len
  }
  c.shadowColor = '#ffbd26'
  c.shadowBlur = 6
  for (const [w, col] of [
    [5.4, '#c97a12'],
    [4, '#ffbc0c'],
    [1.6, '#fff8c0'],
  ] as const) {
    c.lineWidth = w
    c.strokeStyle = col
    c.stroke()
    c.shadowBlur = 0
  }
  for (const [i, star] of stars.entries()) {
    c.save()
    c.translate(star.x, star.y - 15)
    const s = g.reducedMotion ? 0.8 : 0.82 + 0.15 * Math.sin(t * 5 + i)
    c.scale(s, s)
    shape(c, 'M0 -10Q1 -1 8 0Q1 1 0 10Q-1 1 -8 0Q-1 -1 0 -10Z', '#fffcec', 1.5, '#ffad14')
    c.restore()
  }
  c.restore()
}
