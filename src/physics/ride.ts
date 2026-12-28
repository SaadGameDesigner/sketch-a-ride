import {
  World,
  Vec2,
  Box,
  Chain,
  Circle,
  WheelJoint,
  Polygon,
  type Body,
  type Fixture,
  type Contact,
} from 'planck'
import { between, clamp, mix, point as p, transform, type Point, type Transform } from '../core/math'
import { tuning as cfg, HEIGHT, WIDTH } from '../core/config'
import { helmetRadius, RiderMotion } from '../character/pose'
import { center, courses, topEdge } from '../levels/stone'
import type { Level, Portal } from '../levels/level'
import type { Road } from '../drawing/roads'
import { WheelTrace } from '../drawing/trace'
import { m, meters, pixels, vec, read, scale } from './units'
import { tumble, type Limb, type Momentum } from './tumble'

import { collects, mounted } from './pickup'
import { Objectives, enters } from './objectives'

type Status = 'riding' | 'crashing' | 'crashed' | 'victory' | 'missed'
type Reason = 'BONK!' | 'AHHH!' | 'OOF!' | 'ALMOST!' | 'WHOOPS!'
type Cause = 'helmet' | 'wheel' | 'gap' | 'climb' | 'flip' | 'landing' | 'jump' | 'tumble'
type Hit = { speed: number; point: Point; normal: Point }
export const inside = (q: Point, gate: Portal) =>
  ((q.x - gate.x) / gate.rx) ** 2 + ((q.y - gate.y) / gate.ry) ** 2 <= 1

const blend = (a: Transform, b: Transform, t: number): Transform => ({
  x: mix(a.x, b.x, t),
  y: mix(a.y, b.y, t),
  angle: mix(a.angle, b.angle, t),
})

export class Ride {
  readonly objectives: Objectives
  readonly trace = new WheelTrace()
  readonly world = new World(vec(0, cfg.gravity))
  readonly chassis: Body
  readonly wheels: Body[]
  private readonly rider: { fixture: Fixture; center: Vec2 }[]
  private readonly motion = new RiderMotion()
  private readonly mass: number
  private previous: Transform[]
  private impact?: Hit & { reason: Reason; cause: Cause }
  private wheelHit?: Hit
  private stalled = 0
  private furthest = -Infinity
  private overturned = 0
  private airTime = 0
  private takeoff?: Transform
  private pending?: 'BACKFLIP!' | 'FRONTFLIP!' | 'NICE LANDING!'
  safeFlip = false
  pickedAt?: number
  private balancedTicks = 0
  stunt?: { text: string; at: number }
  touchdown?: Hit
  cause: Cause = 'tumble'
  status: Status = 'riding'
  elapsed = 0
  grounded = 2
  landing = 0
  crashTime = 0
  reason?: Reason
  impactPoint = p(0, 0)
  contactPoint?: Point
  limbs: Limb[] = []

  constructor(
    readonly level: Level,
    roads: Road[],
  ) {
    // A fresh world owns exactly one attempt. Connection markers have no fixtures.
    this.objectives = new Objectives(level, roads)
    const ground = this.world.createBody()
    for (const platform of level.platforms) {
      for (const row of courses(platform)) {
        const { width: w, height: h } = row
        const box = ground.createFixture(new Box(m(w / 2), m(h / 2), meters(center(row)), platform.angle), {
          friction: 0.85,
        })
        this.objectives.register(box, platform.id, topEdge(platform))
      }
    }
    // Ghost neighbors only suppress duplicate endpoint normals at exact joins.
    // They never add a collidable segment across a gap.
    const joins = new Map<string, Point[]>()
    const key = (q: Point) => q.x + ',' + q.y
    const link = (q: Point, other: Point) => {
      const id = key(q)
      if (!joins.has(id)) joins.set(id, [])
      joins.get(id)!.push(other)
    }
    for (const platform of level.platforms) {
      const [left, right] = topEdge(platform)
      link(left, right)
      link(right, left)
    }
    for (const { top } of level.meshes) {
      // The first and last chords give joined ink its local ghost neighbors.
      link(top[0], top[1])
      link(top.at(-1)!, top.at(-2)!)
    }
    for (const road of roads)
      if (road.length > 1) {
        link(road[0], road[1])
        link(road.at(-1)!, road.at(-2)!)
      }
    const neighbor = (q: Point, next: Point) => {
      const ends = joins.get(key(q))!
      if (ends.length !== 2) return
      const other = ends.find((v) => v !== next)
      if (!other) return
      const dx = next.x - q.x,
        dy = next.y - q.y,
        ox = other.x - q.x,
        oy = other.y - q.y
      if (dx * ox + dy * oy < -0.92 * Math.hypot(dx, dy) * Math.hypot(ox, oy)) return meters(other)
    }
    for (const { id, top, bottom, outline } of level.meshes) {
      const left = top[0],
        right = top.at(-1)!
      const prev = neighbor(left, top[1]),
        next = neighbor(right, top.at(-2)!)
      if (!prev && !next) {
        const surface = ground.createFixture(new Chain(outline.map(meters), true), { friction: 0.85 })
        this.objectives.register(surface, id, top)
        continue
      }
      // A smooth ink join has three edges at the pin. Give the top the ink
      // tangent, and stop the cap's rounded tip from kicking the wheel above it.
      // Ghost vertices have no collision geometry. Each real edge appears once.
      const upper = new Chain(top.map(meters))
      upper.setPrevVertex(prev ?? meters(bottom[0]))
      upper.setNextVertex(next ?? meters(bottom.at(-1)!))
      const lower = new Chain([right, ...bottom.slice().reverse(), left].map(meters))
      lower.setPrevVertex(meters(next ? between(right, bottom.at(-1)!, -1) : top.at(-2)!))
      lower.setNextVertex(meters(prev ? between(left, bottom[0], -1) : top[1]))
      this.objectives.register(ground.createFixture(upper, { friction: 0.85 }), id, top)
      ground.createFixture(lower, { friction: 0.85 })
    }
    for (const road of roads) {
      if (road.length < 2) continue
      const chain = new Chain(road.map(meters))
      const prev = neighbor(road[0], road[1]),
        next = neighbor(road.at(-1)!, road.at(-2)!)
      if (prev) chain.setPrevVertex(prev)
      if (next) chain.setNextVertex(next)
      const fixture = ground.createFixture(chain, { friction: 0.85 })
      this.objectives.registerRoad(fixture, road)
      this.trace.register(fixture, road)
    }
    const spawn = level.spawn
    const options = { bullet: true, linearVelocity: vec(cfg.initial, 0) }
    const frame = (this.chassis = this.world.createDynamicBody({
      ...options,
      position: meters(spawn),
      angularDamping: 0,
    }))
    const fixture = { filterGroupIndex: -1, friction: 0.35 }
    frame.createFixture(
      new Polygon([vec(-33, 0), vec(-15, -28), vec(17, -21), vec(34, 0), vec(-3, 6)]),
      { ...fixture, density: 2.3 },
    )
    // Massless circles follow the same local joints as the drawing. Updating
    // their centers never changes the bike's mass, inertia or shape topology.
    this.rider = Array.from({ length: 7 }, (_, i) => {
      const at = i ? between(this.posture.seat, this.posture.neck, (i - 1) / 5) : this.posture.head
      const shape = new Circle(meters(at), m(i ? 3.8 : helmetRadius))
      const part = frame.createFixture(shape, { ...fixture, userData: i ? 'torso' : 'helmet' })
      return { fixture: part, center: shape.getCenter() }
    })
    this.wheels = [-1, 1].map((sign) => {
      const position = vec(spawn.x + (sign * cfg.base) / 2, spawn.y)
      const wheel = this.world.createDynamicBody({
        ...options,
        position,
        angularVelocity: cfg.initial / cfg.radius,
      })
      wheel.createFixture(new Circle(m(cfg.radius)), { ...fixture, friction: 0.96, density: 0.35 })
      this.world.createJoint(
        new WheelJoint(
          { frequencyHz: cfg.suspension, dampingRatio: cfg.damping },
          frame,
          wheel,
          position,
          new Vec2(0, 1),
        ),
      )
      return wheel
    })
    this.mass = frame.getMass() + this.wheels[0].getMass() * 2
    this.previous = this.snapshot()
    this.world.on('begin-contact', (contact) => this.collide(contact))
  }

  dispose() {
    // Planck removes the attached fixtures, contacts and joints with each body.
    let body = this.world.getBodyList()
    while (body) {
      const next = body.getNext()
      this.world.destroyBody(body)
      body = next
    }
    this.limbs.length = 0
  }
  get velocity() {
    return pixels(this.chassis.getLinearVelocity())
  }
  get frame() {
    return read(this.chassis)
  }
  get posture() {
    return this.motion.body
  }
  // Read-only cues for the illustrator. None of these participate in scoring or control.
  get hitSpeed() {
    return this.impact?.speed ?? 0
  }
  get flightSeconds() {
    return this.airTime
  }
  get rotation() {
    return this.takeoff ? this.frame.angle - this.takeoff.angle : 0
  }
  get settled() {
    return this.balancedTicks * cfg.step >= 0.1
  }
  get crank() {
    return this.motion.phase
  }
  get expression() {
    return this.stunt ? 'excited' : this.motion.expression
  }
  get scarfVelocity() {
    const trunk = this.limbs[0]
    const body = trunk?.body ?? this.chassis
    const neck = trunk ? vec(trunk.length / 2, 0) : meters(this.posture.neck)
    return pixels(body.getLinearVelocityFromLocalPoint(neck))
  }
  get scarfAngle() {
    const trunk = this.limbs[0]
    if (!trunk) return this.chassis.getAngle()
    const { seat, neck } = this.posture
    return trunk.body.getAngle() - Math.atan2(neck.y - seat.y, neck.x - seat.x)
  }
  private snapshot() {
    return [this.frame, ...this.wheels.map(read)]
  }
  sample(alpha: number) {
    const current = this.snapshot()
    if (this.status === 'crashed' || this.status === 'victory' || this.status === 'missed') return current
    return current.map((v, i) => blend(this.previous[i], v, alpha))
  }
  private collide(c: Contact) {
    if (this.status !== 'riding') return
    const a = c.getFixtureA(),
      b = c.getFixtureB()
    const part = a.getUserData() ?? b.getUserData()
    const wm = c.getWorldManifold(null)
    if (!wm || !wm.points.length) return
    // Capture the closing speed before the solver and suspension absorb it.
    const first = a.getBody().isDynamic()
    const body = first ? a.getBody() : b.getBody()
    const normal = Vec2.mul(first ? -1 : 1, wm.normal)
    const v = body.getLinearVelocityFromWorldPoint(wm.points[0])
    const speed = Math.max(0, -Vec2.dot(normal, v) * scale)
    const hit = { point: pixels(wm.points[0]), normal: p(normal.x, normal.y), speed }
    const wheel = body !== this.chassis
    if (wheel) this.objectives.wheel(first ? b : a, hit.point, hit.normal, this.takeoff?.x, this.airTime, this.frame.x)
    if (wheel && normal.y < -0.18 && speed > (this.wheelHit?.speed ?? 0)) this.wheelHit = hit
    if (this.impact?.cause === 'helmet') return
    if (part === 'helmet' || part === 'torso') {
      this.impact =
        part === 'helmet'
          ? { ...hit, reason: 'BONK!', cause: 'helmet' }
          : { ...hit, reason: 'OOF!', cause: 'tumble' }
    } else if (!this.impact) {
      const blocked = body === this.wheels[1] && normal.x < -0.89 && speed > 240
      if (blocked || speed > cfg.hardImpact)
        this.impact = { ...hit, reason: 'OOF!', cause: blocked ? 'wheel' : 'landing' }
    }
  }

  // Contact normals are measured independently, including on convex ramps.
  private support() {
    let nx = 0,
      ny = 0
    this.grounded = 0
    for (const wheel of this.wheels) {
      let bestY = -0.18,
        bestX = 0
      for (let edge = wheel.getContactList(); edge; edge = edge.next) {
        const c = edge.contact
        if (!c.isTouching() || !c.isEnabled()) continue
        const manifold = c.getWorldManifold(null)
        if (!manifold) continue
        const n = manifold.normal
        const sign = c.getFixtureA().getBody() === wheel ? -1 : 1
        if (sign * n.y < -0.18)
          this.trace.contact(
            sign < 0 ? c.getFixtureB() : c.getFixtureA(),
            sign < 0 ? c.getChildIndexB() : c.getChildIndexA(),
            manifold.points[0],
            this.elapsed,
          )
        if (this.level.objectives?.checkpoints && sign*n.y < -0.18)
          this.objectives.support(
            sign < 0 ? c.getFixtureB() : c.getFixtureA(),
            sign < 0 ? c.getChildIndexB() : c.getChildIndexA(),
            pixels(manifold.points[0]),
          )
        if (sign * n.y < bestY) {
          bestY = sign * n.y
          bestX = sign * n.x
        }
      }
      if (bestY < -0.18) {
        nx += bestX
        ny += bestY
        this.grounded++
      }
    }
    if (this.grounded) return Math.atan2(nx, -ny)
  }

  private drive(angle: number) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const v = this.velocity
    const speed = v.x * c + v.y * s
    const push = clamp(this.elapsed / cfg.pushSeconds, 0, 1)
    const power = cfg.driveMax * (0.65 + 0.35 * push) * (this.grounded === 2 ? 1 : 0.88)
    const drive = clamp(cfg.driveGain * (cfg.target - speed), -cfg.coastBrake, power)
    const force = this.mass * m(drive)
    this.chassis.applyForceToCenter(new Vec2(force * c, force * s), true)
    // Bounded pitch assist, only when touching ground. Never pin the frame to a curve.
    const error = Math.sin(angle - this.chassis.getAngle())
    const alpha = clamp(85 * error - 7 * this.chassis.getAngularVelocity(), -26, 26)
    this.chassis.applyTorque(this.chassis.getInertia() * alpha * (this.grounded === 2 ? 1 : 0.32), true)
    return drive
  }

  private crash(reason: Reason, cause: Cause, incoming: Momentum) {
    this.status = 'crashing'
    this.reason = reason
    const rotation = this.takeoff ? this.takeoff.angle - this.frame.angle : 0
    this.cause = rotation > Math.PI * 0.8 || this.pending === 'BACKFLIP!' ? 'flip' : cause
    this.stunt = undefined
    this.contactPoint = this.impact?.point
    this.impactPoint = this.contactPoint ?? transform(this.posture.head, this.frame)
    for (const part of this.rider) this.chassis.destroyFixture(part.fixture)
    this.limbs = tumble(this.world, this.chassis, this.posture, incoming)
    // A struck head or torso recoils at the point of contact. A stopped front
    // wheel instead lets the rider travel forward under their own momentum.
    if (this.impact && (cause === 'helmet' || cause === 'tumble')) {
      const part = this.limbs[cause === 'helmet' ? 1 : 0].body
      const kick = part.getMass() * m(Math.min(540, this.impact.speed * 1.16))
      part.applyLinearImpulse(Vec2.mul(kick, this.impact.normal), meters(this.impact.point), true)
    }
  }

  private flight(tangent: number | undefined) {
    const q = this.previous[0]
    if (tangent === undefined) {
      this.takeoff ??= q
      this.airTime += cfg.step
      if (this.airTime > 0.05) this.pending = undefined
    } else {
      const start = this.takeoff
      if (start && this.airTime > 0.14 && Math.hypot(q.x - start.x, q.y - start.y) > 35) {
        // Planck angles are continuous. A full rotation must be entirely airborne.
        if (start.angle - q.angle >= 2 * Math.PI) this.pending = 'BACKFLIP!'
        else if (q.angle - start.angle >= 2 * Math.PI) this.pending = 'FRONTFLIP!'
        else if (this.airTime > 0.38 && this.landing > 0) this.pending = 'NICE LANDING!'
      }
      this.takeoff = undefined
      this.airTime = 0
    }
    const level = tangent !== undefined && Math.cos(q.angle - tangent) > 0.92
    // Support at the start of this tick comes from the last completed
    // solver step. The impact step cannot contribute a pre-landing tick.
    this.balancedTicks = this.grounded === 2 && level ? this.balancedTicks + 1 : 0
    this.objectives.balance(this.balancedTicks)
    if (this.pending && this.balancedTicks * cfg.step >= 0.1) {
      if (this.pending !== 'NICE LANDING!') this.safeFlip = true
      this.stunt = { text: this.pending, at: this.elapsed }
      this.pending = undefined
    }
    if (this.stunt && this.elapsed - this.stunt.at > 0.72) this.stunt = undefined
  }
  step() {
    const dt = cfg.step
    if (this.status === 'crashed' || this.status === 'victory' || this.status === 'missed') return
    this.previous = this.snapshot()
    if (this.status === 'crashing') {
      this.crashTime += dt
      if (this.crashTime >= cfg.crashPause) this.world.step(dt, 10, 4)
      if (this.crashTime >= cfg.crashTime) this.status = 'crashed'
      return
    }
    this.elapsed += dt
    const coin = this.pickedAt === undefined ? this.level.coin : undefined
    const before = coin && mounted(this.previous, this.posture)
    const oldHip = transform(this.posture.seat, this.previous[0])
    const incoming = this.velocity
    const tangent = this.support()
    this.flight(tangent)
    const drive = tangent === undefined ? 0 : this.drive(tangent)
    const travel = this.wheels.reduce(
      (sum, wheel) => sum - (this.chassis.getLocalPoint(wheel.getPosition()).y * scale) / 2,
      0,
    )
    const speed = Math.hypot(incoming.x, incoming.y)
    this.motion.step(speed, incoming.y, tangent, drive, this.airTime, this.landing, travel, this.elapsed)
    const { head, seat, neck } = this.posture
    this.rider.forEach(({ center }, i) => {
      const at = i ? between(seat, neck, (i - 1) / 5) : head
      center.set(m(at.x), m(at.y))
    })
    this.chassis.synchronizeFixtures()
    const momentum = {
      velocity: this.chassis.getLinearVelocity().clone(),
      spin: this.chassis.getAngularVelocity(),
    }
    this.landing = 0
    this.world.step(dt, 12, 5)
    const q = this.frame
    if (this.impact) return this.crash(this.impact.reason, this.impact.cause, momentum)
    if (this.wheelHit && this.airTime > 0.055 && this.wheelHit.speed > cfg.landing) {
      this.landing = this.wheelHit.speed
      this.touchdown = this.wheelHit
    }
    this.wheelHit = undefined
    if (q.y > HEIGHT - 37 || q.x < -70 || q.x > WIDTH + 70) {
      return this.crash(
        Math.abs(q.angle) > Math.PI ? 'WHOOPS!' : q.x > this.level.goal.x - 210 ? 'ALMOST!' : 'AHHH!',
        this.takeoff && this.takeoff.angle < -0.25 ? 'jump' : 'gap',
        momentum,
      )
    }
    if (q.x > this.furthest + 7) {
      this.stalled = 0
      this.furthest = q.x
    } else this.stalled += dt
    this.overturned = Math.cos(q.angle) < -0.18 && this.grounded ? this.overturned + dt : 0
    if (this.overturned > 0.12 || this.stalled > cfg.stallSeconds || this.elapsed > 15)
      return this.crash('WHOOPS!', q.angle < -0.45 || incoming.x < 0 ? 'climb' : 'tumble', momentum)
    // Resolve impacts first. Sensors cannot impart impulses or award a ragdoll a win.
    const hip = transform(this.posture.seat,q)
    if (coin && before && collects(coin,before,mounted(this.snapshot(),this.posture)))
      this.pickedAt = this.elapsed
    this.objectives.traverse(oldHip, hip, this.elapsed)
    if (enters(oldHip,hip,this.level.goal))
      this.status = this.objectives.missing ? 'missed' : 'victory'
  }
}
