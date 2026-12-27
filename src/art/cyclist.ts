import { ink, paper, red, tuning } from '../core/config'
import { between, point as p, type Point, type Transform } from '../core/math'
import { helmetRadius, type Expression, type Pose, type Scarf } from '../character/pose'
import type { Limb } from '../physics/tumble'
import { read } from '../physics/units'
import { line, oval, shape, type Pen } from './pen'

function wheel(c: Pen, w: Transform) {
  c.save()
  c.translate(w.x, w.y)
  c.rotate(w.angle)
  const r = tuning.radius
  oval(c, 0, 0, r - 1.9, r - 1.9, '#fffdfa77', 3.8)
  oval(c, 0, 0, r - 3.8, r - 3.8, '', 0.85, '#97a2ab')
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI * i) / 5
    line(c, [0, 0, (r - 3) * Math.cos(a), (r - 3) * Math.sin(a)], 0.94, '#637083')
  }
  oval(c, 13.2, 0, 3.7, 1.85, '#ffd471', 1.1)
  oval(c, 0, 0, 3, 3, paper, 1.7)
  c.restore()
}
function head(c: Pen, at: Point, t: number, emotion: Expression) {
  c.save()
  c.translate(at.x, at.y)
  const worried = emotion === 'worried'
  const joyful = emotion === 'happy' || emotion === 'excited'
  c.rotate(worried ? -0.16 : -0.06)
  const shell = helmetRadius - 2.15 / 2
  oval(c, 0, 0, shell, shell, '#fff4e2', 2.15)
  shape(c, 'M-12 -1 C-11 -17 10 -16 12 -2 L16 -1.6 Q13 0 10 -1.3 Q0 -3 -12 -1Z', ink, 1.2)
  shape(c, 'M-3 -12 Q2 -12 3 -11 Q6 -8 7 -2.5 L3 -2.6 Q2 -9 -3 -12', red)
  shape(c, 'M-9 -6 Q-8 -9 -5 -10', '', 1.3, '#f7fbff4d')
  for (const x of [3.3, 9]) {
    if (emotion === 'dizzy') {
      line(c, [x - 1, 0, x + 1.2, 2.4], 1.35)
      line(c, [x + 1, 0, x - 1, 2.4], 1.35)
    } else if (joyful || t % 4.35 > 4.21) {
      shape(c, 'M' + (x - 1.4) + ' 2 q1.4 -2.8 2.8 0', '', 1.45)
    } else if (emotion === 'focused') {
      line(c, [x - 1.1, 0.35, x + 0.9, 1.45], 1.3)
      oval(c, x, 1.85, 1, 1.1, ink)
    } else oval(c, x, 1.35, 1.14, worried || emotion === 'surprised' ? 2.2 : 1.72, ink)
  }
  if (worried) shape(c, 'M2 7 Q5 4 8 7', '', 1.6)
  else if (emotion === 'surprised' || emotion === 'dizzy') oval(c, 5.6, 6.6, 1.9, 2.1, ink)
  else if (emotion === 'focused') line(c, [3.5, 6.3, 7.6, 5.8], 1.55)
  else if (joyful) shape(c, 'M1 4.6 Q5 6.1 9 4.6 Q5 13 1 4.6Z', ink, 1.15)
  else shape(c, 'M2 5 Q5.5 10 8.6 5.3', '', 1.58)
  c.restore()
}
function ribbon(c: Pen, start: Point, scarf: Scarf, angle: number) {
  c.save()
  c.translate(start.x, start.y)
  c.rotate(-angle)
  c.beginPath()
  const points = scarf.points
  const edge = (i: number, width: number, extension = 0) => {
    const q = points[i],
      a = points[Math.max(0, i - 1)],
      b = points[Math.min(i + 1, points.length - 1)]
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const dx = (b.x - a.x) / length,
      dy = (b.y - a.y) / length
    c.lineTo(q.x + extension * dx - width * dy, q.y + extension * dy + width * dx)
  }
  const end = points.length - 1
  for (let i = 0; i <= end; i++) edge(i, 3.8)
  edge(end, 3, 7)
  edge(end, 0, 1)
  edge(end, -5, 6)
  for (let i = end; i >= 0; i--) edge(i, -3.2)
  c.closePath()
  c.fillStyle = red
  c.fill()
  c.lineWidth = 1.6
  c.strokeStyle = ink
  c.stroke()
  oval(c, -1, 0, 5, 3.6, red, 1.2)
  c.restore()
}
function frame(c: Pen, crank: number, rearY: number, frontY: number) {
  shape(c, 'M-34 ' + rearY + ' L-4 -2 L-4 6 L-34 ' + (rearY + 2) + 'Z', paper, 1.5)
  line(c, [-4, 2, -16, -28], 5.2)
  line(c, [18, -21, 15, -35], 4.8)
  for (const [weight, color] of [
    [6.7, ink],
    [3.6, red],
  ] as const) {
    line(c, [-34, rearY, -13, -21, 18, -24, -4, 2, -13, -21], weight, color)
    line(c, [17, -26, 34, frontY], weight, color)
  }
  line(c, [-33, rearY, -5, 2], 3.8)
  line(c, [-33, rearY, -5, 2], 1.9, red)
  oval(c, -15, -29, 9.3, 3.25, ink)
  line(c, [15, -35, 21, -35], 4.5)
  oval(c, -4, 2, 5.1, 5.1, '#d6dae0', 2.1)
  line(c, [-4, 2, -4 + 11 * Math.cos(crank), 2 + 11 * Math.sin(crank)], 2.6)
}
function leg(c: Pen, seat: Point, { knee, foot }: Pose['legs'][0], near: boolean) {
  const color = near ? ink : '#374962'
  line(c, [seat.x, seat.y, knee.x, knee.y, foot.x, foot.y], near ? 6.4 : 5.1, color)
  line(c, [foot.x - 3, foot.y, foot.x + 6, foot.y], 4.3, color)
  line(c, [foot.x - 4, foot.y + 2, foot.x + 4, foot.y + 2], 1.6)
}
function arm(c: Pen, start: Point, { elbow, hand }: Pose['arms'][0], color = ink) {
  line(c, [start.x, start.y, elbow.x, elbow.y, hand.x, hand.y], 5.1, color)
  oval(c, hand.x, hand.y, 2.8, 2.8, color)
}

export function cyclist(
  c: Pen,
  bike: Transform[],
  body: Pose,
  scarf: Scarf,
  crank: number,
  t: number,
  emotion: Expression,
  wave: number,
  limbs: Limb[],
) {
  const [chassis, rear, front] = bike
  wheel(c, rear)
  wheel(c, front)
  c.save()
  c.translate(chassis.x, chassis.y)
  c.rotate(chassis.angle)
  const { seat, neck, legs, arms } = body
  if (!limbs.length) {
    leg(c, seat, legs[1], false)
    arm(c, neck, arms[0], '#374962')
  }
  // Project both live axle positions onto the suspension axis in frame space.
  const offset = (q: Point) =>
    (q.y - chassis.y) * Math.cos(chassis.angle) - (q.x - chassis.x) * Math.sin(chassis.angle)
  frame(c, crank, offset(rear), offset(front))
  if (!limbs.length) {
    ribbon(c, neck, scarf, chassis.angle)
    line(c, [seat.x, seat.y, neck.x, neck.y], 7.6)
    leg(c, seat, legs[0], true)
    if (wave)
      arm(c, neck, {
        elbow: between(arms[1].elbow, p(-14, -61), wave),
        hand: between(arms[1].hand, p(-14 + Math.cos(t * 11) * 4, -76), wave),
      })
    else arm(c, neck, arms[1])
    head(c, body.head, t, wave ? 'happy' : emotion)
  }
  c.restore()
  for (const limb of limbs) {
    const q = read(limb.body),
      l = limb.length / 2
    c.save()
    c.translate(q.x, q.y)
    c.rotate(q.angle)
    if (limb.kind === 'head') head(c, p(0, 0), t, 'dizzy')
    else {
      line(c, [-l, 0, l, 0], limb.kind === 'torso' ? 7.6 : limb.kind === 'leg' ? 6 : 5.1)
      if (limb.kind === 'torso') {
        ribbon(c, p(l, 0), scarf, q.angle)
      }
    }
    c.restore()
  }
}
