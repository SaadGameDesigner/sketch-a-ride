import { HEIGHT, tuning } from '../core/config'
import { clamp, mix, point as p, type Point, type Transform } from '../core/math'
import type { Ride } from '../physics/ride'
import { read, pixels } from '../physics/units'
import { headCenter, type Expression } from './pose'

export type Face = Expression | 'grin' | 'relief' | 'strain' | 'sheepish' | 'panic'
const jokes = {
  wheel: ['I meant to do that.', 'Brakes would be nice!', 'That was a short stop.'],
  gap: ['Where’s the road?!', 'I can’t pedal air!', 'I forgot my wings!'],
  jump: ['Where’s the road?!', 'A little more runway?', 'So close! One more ride?'],
  helmet: ['Helmet works!', 'My helmet saved me!', 'That tickled my helmet.'],
  flip: ['Nailed half of it!', 'Which way is up?', 'Almost nailed it!'],
  climb: ['My legs have resigned.', 'I need stronger legs!', 'That hill won round one.'],
  disaster: ['Let’s forget that one.', 'I’ll get the wheel!', 'Some assembly required.'],
  landing: ['That was a hard landing!', 'Both wheels next time!'],
  tumble: ['Did anyone see that?', 'I meant to do that.'],
}
export type Reaction = keyof typeof jokes
const encouragement = [
  'We’ve got this!',
  'One more try?',
  'I’m ready. Let’s roll!',
  'We’re getting closer!',
]

// Remember the last delivery across attempts, not across levels.
export class Dialogue {
  private turns = new Map<string, number>()
  private last = ''
  private pick(key: string, pool: string[]) {
    let turn = this.turns.get(key) ?? 0
    if (pool[turn % pool.length] === this.last) turn++
    this.turns.set(key, turn + 1)
    this.last = pool[turn % pool.length]
    return this.last
  }
  loss(kind: Reaction, streak: number) {
    return streak >= 4 && streak % 3 !== 0
      ? this.pick('encourage', encouragement)
      : this.pick(kind, jokes[kind])
  }
  scratch() {
    return this.pick('scratch', ['New plan!', 'Where was I?', 'Fresh page, fresh legs!'])
  }
  win(lines: string[]) {
    return this.pick(
      'win',
      lines.length === 1 && this.last === lines[0] ? ['High five!', 'Teamwork!'] : lines,
    )
  }
  retry(lines: string[], streak: number) {
    const options = lines.filter((line) => line && line !== this.last && !/you forgot/i.test(line))
    return streak < 3 && options.length
      ? this.pick('edit', options)
      : this.pick('encourage', encouragement)
  }
}

// One attempt owns all of its cosmetic state. Never write into Ride, live IK or the ragdoll.
export class Reactions {
  face: Face = 'calm'
  gaze = p(0, 0)
  brow = 0
  gesture?: 'scratch' | 'thumb'
  gestureAge = 0
  effort = 0
  backward = false
  extraCrank = 0
  kind?: Reaction
  age = 0
  major = false
  loose?: Transform
  private launch?: Transform & { velocity: Point; spin: number }
  private dropVelocity?: Point
  private origin?: Point
  private lastBrow = -10
  private slow = 0
  private landed = -1
  private clears = 0

  clear() {
    if (++this.clears % 2 === 0) this.signal('scratch')
  }
  signal(gesture: 'thumb' | 'scratch') {
    this.gesture = gesture
    this.gestureAge = 0
  }
  idle(spawn: Point, tip: Point | undefined, time: number) {
    const dx = tip ? tip.x - spawn.x - headCenter.x : 0
    const dy = tip ? tip.y - spawn.y - headCenter.y : 0
    const d = Math.max(26, Math.hypot(dx, dy))
    this.gaze.x = mix(this.gaze.x, dx / d, 0.12)
    this.gaze.y = mix(this.gaze.y, dy / d, 0.12)
    if (tip) {
      this.gesture = undefined
      this.origin ??= tip
      if (
        time - this.lastBrow > 4 &&
        this.origin.y - tip.y > 92 &&
        Math.abs(tip.x - this.origin.x) < (this.origin.y - tip.y) * 2.4
      ) {
        this.lastBrow = time
      }
    } else this.origin = undefined
    this.brow = tip ? clamp((this.lastBrow + 0.68 - time) * 6, 0, 1) : 0
    if (this.gesture) {
      this.gestureAge += tuning.step
      if (this.gestureAge > 1.1) this.gesture = undefined
    }
    this.face = this.gesture === 'thumb' ? 'grin' : 'calm'
  }

  riding(ride: Ride) {
    const { frame, velocity: v, flightSeconds: air, elapsed } = ride
    const uphill = ride.grounded && Math.sin(frame.angle) < -0.32 && Math.cos(frame.angle) > 0
    this.slow = uphill && Math.hypot(v.x, v.y) < 145 ? this.slow + tuning.step : 0
    this.effort = mix(this.effort, this.slow > 0.22 ? 1 : 0, 0.09)
    this.backward = !!uphill && v.x < -18 && this.effort > 0.25
    if (ride.landing) this.landed = elapsed

    // The open-gap tumble can already be inverted before the axles leave the
    // page. Look down in world space regardless of the bike's current pitch.
    const drop = air > 0.38 && v.y > 395 && frame.y > HEIGHT - 200
    this.gaze.x = mix(this.gaze.x, drop ? Math.sin(frame.angle) : 0, 0.18)
    this.gaze.y = mix(this.gaze.y, drop ? Math.cos(frame.angle) : 0, 0.18)
    if (drop) this.extraCrank += tuning.step * 27
    else if (this.extraCrank) {
      const phase = Math.atan2(Math.sin(this.extraCrank), Math.cos(this.extraCrank))
      this.extraCrank = Math.abs(phase) < 0.03 ? 0 : phase * 0.87
    }
    if (drop) this.face = Math.cos(frame.angle) < -0.25 && v.y > 480 ? 'panic' : 'surprised'
    else if (air > 0.085) this.face = air > 0.46 && Math.abs(ride.rotation) < 1.1 ? 'surprised' : 'excited'
    else if (this.effort > 0.3) this.face = 'strain'
    else if (ride.settled && elapsed - this.landed < 0.38) this.face = 'relief'
    else if (ride.stunt || Math.hypot(v.x, v.y) > tuning.target * 1.09) this.face = 'excited'
    else if (elapsed < 0.53) this.face = 'grin'
    else this.face = ride.expression
  }

  impact(ride: Ride) {
    this.kind = ride.cause
    // Even a rotating bike can leave the page without ever landing.
    if (this.kind === 'flip' && !ride.contactPoint && ride.flightSeconds > 0) this.kind = 'jump'
    if (this.kind === 'gap' || this.kind === 'jump') this.dropVelocity = ride.velocity
    if (ride.contactPoint && Math.abs(ride.rotation) > 0.8 * Math.PI) this.kind = 'flip'
    this.major = !!ride.contactPoint && ride.hitSpeed > 510
    if (this.major && (this.kind === 'landing' || this.kind === 'wheel') && Math.random() < 0.33) {
      this.kind = 'disaster'
      const wheel = ride.wheels[1]
      this.launch = {
        ...read(wheel),
        velocity: pixels(ride.limbs[0].body.getLinearVelocity()),
        spin: wheel.getAngularVelocity(),
      }
    }
    this.backward = false
    this.effort = 0
    this.tumbling(ride.crashTime)
    return this.kind
  }

  // Coast across the existing impact hold on an open-air fall, then blend
  // back into the moving ragdoll. The physical state never advances early.
  get fallOffset() {
    if (!this.dropVelocity || this.age > 0.31) return
    const hold = Math.min(tuning.crashPause, this.age)
    const dt = hold * clamp((0.31 - this.age) / (0.31 - tuning.crashPause), 0, 1)
    return p(this.dropVelocity.x * dt, this.dropVelocity.y * dt)
  }
  tumbling(t: number) {
    this.age = t
    switch (this.kind) {
      case 'wheel':
        this.face = t < 0.16 ? 'surprised' : t < 0.64 ? 'dizzy' : 'sheepish'
        break
      case 'jump':
      case 'gap':
        this.face = 'panic'
        this.extraCrank += tuning.step * 31
        break
      case 'flip':
        this.face = t < 0.42 ? 'surprised' : 'dizzy'
        break
      case 'climb':
        this.face = 'worried'
        break
      default:
        this.face = 'dizzy'
    }
    if (this.launch && t >= tuning.crashTime) {
      this.loose = undefined
      this.launch = undefined
    }
    if (this.launch) this.loose = bounce(this.launch, t)
  }
}

// Art only. The hops settle on the existing disaster cue's five diminishing taps.
// Stretch the first few drawings without moving an audio or simulation deadline.
function bounce(from: Transform & { velocity: Point; spin: number }, t: number): Transform {
  const beats = [0, 0.21, 0.48, 0.66, 0.78, 0.855]
  const drift = t < 0.21 ? t * (0.48 + (0.52 * t) / 0.21) : t
  const vx = clamp(from.velocity.x * 0.64 + 90, -350, 450)
  let lift = 0
  for (let i = 1; i < beats.length; i++) {
    if (drift > beats[i]) continue
    const fraction = (drift - beats[i - 1]) / (beats[i] - beats[i - 1])
    const height =
      i === 1 ? clamp(24 + Math.abs(from.velocity.y) * 0.045, 26, 56) : 23 * Math.pow(0.45, i - 2)
    lift = 4 * height * fraction * (1 - fraction)
    break
  }
  const roll = drift * (1 - 0.34 * drift)
  return {
    x: from.x + vx * roll,
    y: from.y - lift,
    angle: from.angle + roll * (from.spin * 0.6 + vx / tuning.radius),
  }
}
