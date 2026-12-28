import { palette, type Look } from '../core/economy'
import { ink, paper, red, tuning } from '../core/config'
import { between, clamp, point as p, transform, type Point, type Transform } from '../core/math'
import { helmetRadius, pose, type Pose, type Scarf } from '../character/pose'
import type { Face, Reactions } from '../character/reactions'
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
function head(c: Pen, at: Point, t: number, emotion: Face, helmet: string, act?: Reactions) {
  c.save()
  c.translate(at.x, at.y)
  if (act?.backward) c.scale(-1, 1)
  const worried = emotion === 'worried'
  const joyful = emotion === 'happy' || emotion === 'excited'
  const bashful = emotion === 'sheepish'
  c.rotate(worried ? -0.16 : bashful ? 0.21 : -0.06)
  if (act?.kind === 'helmet') {
    const squash = 0.23 * Math.max(0, 1 - act.age / 0.155)
    c.scale(1 + squash * 0.65, 1 - squash)
  }
  const shell = helmetRadius - 2.15 / 2
  oval(c, 0, 0, shell, shell, '#fff4e2', 2.15)
  shape(c, 'M-12 -1 C-11 -17 10 -16 12 -2 L16 -1.6 Q13 0 10 -1.3 Q0 -3 -12 -1Z', helmet, 1.2)
  shape(c, 'M-3 -12 Q2 -12 3 -11 Q6 -8 7 -2.5 L3 -2.6 Q2 -9 -3 -12', red)
  shape(c, 'M-9 -6 Q-8 -9 -5 -10', '', 1.3, '#f7fbff4d')
  const dx = (act?.gaze.x ?? 0) * 1.55
  const dy = (act?.gaze.y ?? 0) * 1.45
  const brow = act?.brow || 0
  if (brow) {
    c.save()
    c.globalAlpha *= brow
    shape(c, 'M0 0.4 Q1.7 -1.2 4 -0.7', '', 1.3)
    c.restore()
  }
  for (const x of [3, 8.3]) {
    if (emotion === 'dizzy') {
      line(c, [x - 1, 0, x + 1.2, 2.4], 1.35)
      line(c, [x + 1, 0, x - 1, 2.4], 1.35)
    } else if (emotion === 'panic') {
      oval(c, x - 0.5, 2, 2.6, 3.1, '#fff', 1.1)
      const view = c.getTransform()
      const scale = Math.hypot(view.b, view.d) || 1
      oval(c, x - 0.5 + view.b / scale, 2 + (1.1 * view.d) / scale, 1.15, 1.45, ink)
    } else if (emotion === 'strain') {
      line(c, [x - 1.8, 0.2, x + 1, 1.9, x - 1.5, 2.7], 1.55)
    } else if (bashful || emotion === 'relief') {
      shape(c, 'M' + (x - 1.5) + ' 1.4 q1.5 2.1 3 0', '', 1.45)
    } else if (joyful || (emotion === 'calm' && t % 4.35 > 4.21)) {
      shape(c, 'M' + (x - 1.4) + ' 2 q1.4 -2.8 2.8 0', '', 1.45)
    } else if (emotion === 'focused') {
      line(c, [x - 1.1, 0.35, x + 0.9, 1.45], 1.3)
      oval(c, x, 1.85, 1, 1.1, ink)
    } else
      oval(
        c,
        x + dx,
        1.7 + dy + (x === 3 ? brow : 0),
        1.22,
        worried || emotion === 'surprised' ? 2.22 : 1.7,
        ink,
      )
  }
  if (bashful) {
    oval(c, -1, 4, 2.6, 1.3, '#f58a79')
    shape(c, 'M2 6 Q5 10 8 5 L8 6.5', '', 1.6)
  } else if (emotion === 'grin' || emotion === 'strain') {
    shape(
      c,
      emotion === 'grin' ? 'M1 4.8 Q5 6 9 4.5 Q5 13.4 1 4.8Z' : 'M1 7 Q2 3.7 7 5 L8 7.7 Q5 6.7 1 7Z',
      '#fff',
      1.35,
    )
  } else if (emotion === 'panic') oval(c, 4.4, 7.9, 2.4, 2.25, ink)
  else if (worried) shape(c, 'M2 7 Q5 4 8 7', '', 1.6)
  else if (emotion === 'surprised' || emotion === 'dizzy') oval(c, 5.6, 6.6, 1.9, 2.1, ink)
  else if (emotion === 'focused') line(c, [3.5, 6.3, 7.6, 5.8], 1.55)
  else if (joyful) shape(c, 'M1 4.6 Q5 6.1 9 4.6 Q5 13 1 4.6Z', ink, 1.15)
  else shape(c, 'M2 5 Q5.5 10 8.6 5.3', '', 1.58)
  c.restore()
}
function ribbon(c: Pen, start: Point, scarf: Scarf, angle: number, color: string, flick = 0) {
  c.save()
  c.translate(start.x, start.y)
  c.rotate(-angle)
  c.beginPath()
  // Curl the loose end over the helmet, keeping the knot pinned to the neck.
  const points = !flick
    ? scarf.points
    : scarf.points.map((q, i) => {
        const u = i / (scarf.points.length - 1)
        return between(q, p(u * (56 * u - 36), -30 * Math.sin(u * 2.18)), flick)
      })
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
  c.fillStyle = color
  c.fill()
  c.lineWidth = 1.6
  c.strokeStyle = ink
  c.stroke()
  oval(c, -1, 0, 5, 3.6, color, 1.2)
  c.restore()
}
function frame(c: Pen, crank: number, rearY: number, frontY: number, paint: string) {
  shape(c, 'M-34 ' + rearY + ' L-4 -2 L-4 6 L-34 ' + (rearY + 2) + 'Z', paper, 1.5)
  line(c, [-4, 2, -16, -28], 5.2)
  line(c, [18, -21, 15, -35], 4.8)
  for (const [weight, color] of [
    [6.7, ink],
    [3.6, paint],
  ] as const) {
    line(c, [-34, rearY, -13, -21, 18, -24, -4, 2, -13, -21], weight, color)
    line(c, [17, -26, 34, frontY], weight, color)
  }
  line(c, [-33, rearY, -5, 2], 3.8)
  line(c, [-33, rearY, -5, 2], 1.9, paint)
  oval(c, -15, -29, 9.3, 3.25, ink)
  line(c, [15, -35, 21, -35], 4.5)
  oval(c, -4, 2, 5.1, 5.1, '#d6dae0', 2.1)
  line(c, [-4, 2, -4 + 11 * Math.cos(crank), 2 + 11 * Math.sin(crank)], 2.6)
}
// Same wheel, paint and frame as the live bicycle, parked without the rider.
export function parkedBike(c: Pen, look: Look) {
  const half = tuning.base / 2
  wheel(c, { x: -half, y: 0, angle: 0.25 })
  wheel(c, { x: half, y: 0, angle: 1.8 })
  frame(c, 1.87, 0, 0, palette('bike', look.bike))
  line(c, [-11, 13, -3, 13], 3.5)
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

function gesture(c: Pen, body: Pose, act: Reactions) {
  const scratch = act.gesture === 'scratch'
  const t = act.gestureAge
  const k = clamp(Math.min(t, 1.1 - t) * 5, 0, 1)
  const hand = between(body.arms[1].hand, scratch ? p(-10 + Math.sin(t * 28) * 2, -69) : p(25, -55), k)
  arm(c, body.neck, {
    elbow: between(body.arms[1].elbow, scratch ? p(-18, -54) : p(13, -43), k),
    hand,
  })
  if (!scratch) {
    oval(c, hand.x, hand.y, 3.9, 3.5, ink)
    line(c, [hand.x - 1, hand.y, hand.x - 2 + 2 * k, hand.y - 8 * k], 3.6)
  }
}

// Pivot the illustrated links about the original shoulder/hip. The physical
// ragdoll keeps all of its joint limits and carries the full incoming momentum.
function flail(c: Pen, limbs: Limb[], first: number, reach: boolean, age: number) {
  const root = limbs[first]
  let start = transform(p(-root.length / 2, 0), read(root.body))
  const weight = reach ? clamp(Math.min(age * 14, (0.39 - age) * 6), 0, 1) : clamp(age * 28, 0, 1)
  const near = first === 4 || first === 6
  const color = near ? ink : '#374962'
  for (let i = 0; i < (reach ? 2 : 3); i++) {
    const link = limbs[first + i]
    const a = link.body.getAngle()
    const target = reach
      ? (near ? 0.15 : -0.58) + age * 2.4
      : a + Math.sin(age * 36 + i * 1.3) * (near ? 0.85 : -0.85)
    const theta = a + weight * Math.atan2(Math.sin(target - a), Math.cos(target - a))
    const end = p(start.x + link.length * Math.cos(theta), start.y + link.length * Math.sin(theta))
    line(c, [start.x, start.y, end.x, end.y], reach || i === 2 ? 5.1 : 6, color)
    start = end
  }
  if (reach) oval(c, start.x, start.y, 3.5, 3.5, color)
}

export function cyclist(
  c: Pen,
  bike: Transform[],
  body: Pose,
  scarf: Scarf,
  crank: number,
  t: number,
  emotion: Face,
  wave: number,
  limbs: Limb[],
  look: Look,
  act?: Reactions,
  reduced = false,
) {
  const [chassis, rear, front] = bike
  const helmet = palette('helmet', look.helmet)
  const ribbonColor = palette('scarf', look.scarf)
  wheel(c, rear)
  wheel(c, (!reduced && act?.loose) || front)
  c.save()
  c.translate(chassis.x, chassis.y)
  c.rotate(chassis.angle)
  const { neck, arms } = body
  const effort = act?.effort ?? 0
  const seat = effort ? p(body.seat.x - 2.4 * effort, body.seat.y - 1.2 * effort) : body.seat
  // Keep the feet opposite and attached even during the last frantic revolutions.
  const spin = reduced ? 0 : (act?.extraCrank ?? 0)
  crank += spin
  const legs = spin && !limbs.length ? pose(crank, 0, 0, 1).legs : body.legs
  if (!limbs.length) {
    leg(c, seat, legs[1], false)
    arm(c, neck, arms[0], '#374962')
  }
  // Project both live axle positions onto the suspension axis in frame space.
  const offset = (q: Point) =>
    (q.y - chassis.y) * Math.cos(chassis.angle) - (q.x - chassis.x) * Math.sin(chassis.angle)
  frame(c, crank, offset(rear), offset(front), palette('bike', look.bike))
  if (!limbs.length) {
    ribbon(c, neck, scarf, chassis.angle, ribbonColor)
    line(c, [seat.x, seat.y, neck.x, neck.y], 7.6)
    leg(c, seat, legs[0], true)
    if (spin && act?.face === 'panic') {
      c.save()
      c.translate(-4, 2)
      c.rotate(crank)
      shape(c, 'M-19 0 Q-19 9 -12 13 M19 0 Q19 -9 12 -13', '', 1.55)
      c.restore()
    }
    if (wave)
      arm(c, neck, {
        elbow: between(arms[1].elbow, p(-14, -61), wave),
        hand: between(arms[1].hand, p(-14 + Math.cos(t * 11) * 4, -76), wave),
      })
    else if (!act?.gesture || reduced) arm(c, neck, arms[1])
    head(c, body.head, t, wave ? 'happy' : (act?.face ?? emotion), helmet, act)
    if (act?.gesture && !reduced) gesture(c, body, act)
    if (effort > 0.15) {
      c.save()
      c.globalAlpha *= effort
      c.translate(body.head.x, body.head.y)
      for (const side of [-1, 1]) {
        c.save()
        c.rotate(side * 1.16 - 0.42)
        c.translate(0, -17 - (reduced ? 0 : 2 * Math.sin(t * 14 + side)))
        shape(c, 'M0 0 Q-5 -7 0 -7 Q5 -7 0 0', '#67cced', 1.25)
        c.restore()
      }
      c.restore()
    }
  }
  c.restore()
  const reach = !reduced && act?.kind === 'wheel' && act.age < 0.39
  const kicking = !reduced && (act?.kind === 'gap' || act?.kind === 'jump')
  for (const [index, limb] of limbs.entries()) {
    if (reach && limb.kind === 'arm') {
      if (index === 2 || index === 4) flail(c, limbs, index, true, act.age)
      continue
    }
    if (kicking && (limb.kind === 'foot' || limb.kind === 'leg')) {
      if (index === 6 || index === 9) flail(c, limbs, index, false, act.age)
      continue
    }
    const q = read(limb.body),
      l = limb.length / 2
    c.save()
    c.translate(q.x, q.y)
    c.rotate(q.angle)
    if (limb.kind === 'head') head(c, p(0, 0), t, act?.kind ? act.face : 'dizzy', helmet, act)
    else {
      line(c, [-l, 0, l, 0], limb.kind === 'torso' ? 7.6 : limb.kind === 'leg' ? 6 : 5.1)
      if (limb.kind === 'torso') {
        const flick = reach ? Math.sin((Math.PI * act.age) / 0.39) : 0
        ribbon(c, p(l, 0), scarf, q.angle, ribbonColor, flick)
      }
    }
    c.restore()
  }
}
