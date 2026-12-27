import { between, clamp, distance, mix, point as p, type Point } from '../core/math'
import { tuning } from '../core/config'

export const headCenter = p(3, -63)
export const helmetRadius = 13.2
export type Expression = 'calm' | 'focused' | 'surprised' | 'worried' | 'dizzy' | 'excited' | 'happy'
export const hip = p(-15, -30)
export const grip = p(19, -35)

// Two-link IK in bicycle coordinates. Bend direction discriminates knees and elbows.
function bend(a: Point, b: Point, length: number, sign: number) {
  const d = Math.max(0.01, distance(a, b))
  const h = (Math.sqrt(Math.max(0, length * length - (d * d) / 4)) * sign) / d
  const m = between(a, b, 0.5)
  return p(m.x + (b.y - a.y) * h, m.y - (b.x - a.x) * h)
}
export function pose(phase: number, lean: number, compression: number, air: number, tuck = 0) {
  // Keep the hips close to the saddle. Most impact travel goes through the elbows.
  const seat = p(hip.x - air * 1.4, hip.y + compression * 0.42 - air * 2.4)
  const head = p(headCenter.x + lean, headCenter.y + compression + tuck + lean * 0.3 - air)
  const neck = p(head.x - 5, head.y + 14)
  const legs = [0, Math.PI].map((offset) => {
    const a = phase + offset
    const foot = p(-4 + 11 * Math.cos(a), 2 + 11 * Math.sin(a))
    return { knee: bend(seat, foot, 24.2, 1), foot }
  })
  const arms = [0, 1].map((i) => {
    const hand = p(grip.x + i * 2, grip.y + i)
    return { elbow: bend(neck, hand, 14.5 + i, -1), hand }
  })
  return { head, neck, seat, legs, arms }
}
export type Pose = ReturnType<typeof pose>

// Filter on the simulation clock so the helmet, pedals and drawing share one pose.
export class RiderMotion {
  phase = 0.5
  body = pose(this.phase, 0, 0, 0)
  private cadence = 4
  private lean = 0
  private tuck = 0
  private flex = 0
  private flying = 0
  private impact = 0
  private grade = 0
  expression: Expression = 'calm'

  step(
    speed: number,
    vertical: number,
    slope: number | undefined,
    drive: number,
    airtime: number,
    landing: number,
    travel: number,
    elapsed: number,
  ) {
    const air = clamp((airtime - 0.025) * 12, 0, 1)
    const effort = clamp(drive / tuning.driveMax, 0, 1)
    this.grade = mix(this.grade, slope === undefined ? 0 : Math.sin(slope), 0.1)
    const climb = clamp(-this.grade * 3, 0, 1)
    const downhill = clamp(this.grade * 3, 0, 1)
    const coast = downhill > 0.22 && drive <= 0
    const rpm = coast || slope === undefined ? 0 : clamp(speed / 45 + effort * 3, 0, 11)
    this.cadence = mix(this.cadence, rpm, rpm ? 0.12 : 0.085)
    this.phase += this.cadence * tuning.step
    const push = Math.sin(Math.PI * Math.min(1, elapsed / 0.42))
    const effortBend = Math.sin(this.phase * 2) * 0.45 * effort
    this.lean = mix(this.lean, push * 2.4 + effort * 1.15 + climb * 3 + downhill * 0.8, 0.12)
    this.flying = mix(this.flying, air, 0.13)
    const brace = air * clamp((vertical - 50) / 230, 0, 1)
    this.tuck = mix(this.tuck, downhill * 2.7 + brace * 2.2 + effortBend, 0.14)
    this.impact = Math.max(this.impact * 0.91, Math.min(7, landing / 53))
    this.flex = mix(this.flex, this.impact + clamp(travel, 0, 2.4), 0.25)
    this.body = pose(this.phase, this.lean, this.flex, this.flying, this.tuck)
    this.expression =
      airtime > 0.1
        ? vertical > 255
          ? 'worried'
          : vertical < -80
            ? 'excited'
            : 'surprised'
        : climb > 0.34 || effort > 0.7 || this.flex > 2
          ? 'focused'
          : 'calm'
  }
}

export class Scarf {
  points = Array.from({ length: 9 }, (_, i) => p(-i * 6, 0))
  private v = this.points.map(() => p(0, 0))
  private last = p(0, 0)
  private pull = p(0, 0)
  private phase = 0

  // Offsets in world axes, so gravity and wind keep their direction during flips.
  tick(velocity: Point, angle = 0) {
    const { x, y } = velocity
    this.pull.x = this.pull.x * 0.9 + clamp(x - this.last.x, -90, 90)
    this.pull.y = this.pull.y * 0.9 + clamp(y - this.last.y, -90, 90)
    this.last = velocity
    const wind = -1.65 - x * 0.009 - this.pull.x * 0.022
    const gravity = 0.36 - y * 0.011 - this.pull.y * 0.013
    this.phase += tuning.step * (4 + Math.abs(x) * 0.012)
    let tangent = angle + Math.PI
    for (let i = 1; i < this.points.length; i++) {
      const q = this.points[i],
        v = this.v[i],
        prev = this.points[i - 1]
      const flutter = Math.sin(this.phase - i * 0.7) * (0.45 + Math.abs(x) * 0.002)
      const dx = q.x + v.x * 0.78 + wind * 0.22 - prev.x
      const dy = q.y + v.y * 0.78 + (gravity + flutter) * 0.22 - prev.y
      // The knot points behind the shoulders. Limit each bend so sudden
      // deceleration cannot fold the whole ribbon back into the rider.
      const bend = Math.atan2(dy, dx) - tangent
      tangent += clamp(Math.atan2(Math.sin(bend), Math.cos(bend)), -0.28, 0.28)
      v.x = prev.x + Math.cos(tangent) * 6 - q.x
      v.y = prev.y + Math.sin(tangent) * 6 - q.y
      q.x += v.x
      q.y += v.y
    }
  }
}
