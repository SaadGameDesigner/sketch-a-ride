import { Box, Circle, RevoluteJoint, Vec2, type Body, type World } from 'planck'
import { helmetRadius, type Pose } from '../character/pose'
import { between, distance, transform, type Point } from '../core/math'
import { m, meters, read } from './units'

export type Limb = { body: Body; length: number; kind: 'head' | 'torso' | 'arm' | 'leg' | 'foot' }

export type Momentum = { velocity: Vec2; spin: number }

export function tumble(world: World, chassis: Body, pose: Pose, incoming: Momentum) {
  const limbs: Limb[] = []
  const frame = read(chassis)
  const at = (p: Point) => meters(transform(p, frame))
  function part(a: Point, b: Point, kind: Limb['kind'], parent?: Body) {
    const length = distance(a, b)
    const position = at(between(a, b, 0.5))
    // The bike has already taken the collision impulse. The rider carries on
    // from the pre-contact velocity at each limb, including v = omega x r.
    const radius = Vec2.sub(position, chassis.getWorldCenter())
    const velocity = Vec2.add(incoming.velocity, Vec2.cross(incoming.spin, radius))
    const body = world.createDynamicBody({
      position,
      angle: frame.angle + Math.atan2(b.y - a.y, b.x - a.x),
      linearVelocity: velocity,
      angularVelocity: incoming.spin,
      angularDamping: 0.45,
      bullet: true,
    })
    const r = kind === 'torso' ? 4 : 2.7
    body.createFixture(kind === 'head' ? new Circle(m(helmetRadius)) : new Box(m(length / 2), m(r)), {
      density: kind === 'head' ? 0.5 : 1.8,
      friction: 0.62,
      restitution: 0.18,
      filterGroupIndex: -1,
    })
    if (parent) {
      const range = kind === 'head' ? 0.55 : 1.65
      world.createJoint(
        new RevoluteJoint(
          { enableLimit: true, lowerAngle: -range, upperAngle: range },
          parent,
          body,
          at(a),
        ),
      )
    }
    limbs.push({ body, kind, length })
    return body
  }
  const trunk = part(pose.seat, pose.neck, 'torso')
  const head = part(pose.head, pose.head, 'head')
  world.createJoint(
    new RevoluteJoint(
      { enableLimit: true, lowerAngle: -0.65, upperAngle: 0.65 },
      trunk,
      head,
      at(pose.neck),
    ),
  )
  for (const { elbow, hand } of pose.arms) {
    const upper = part(pose.neck, elbow, 'arm', trunk)
    part(elbow, hand, 'arm', upper)
  }
  for (const { knee, foot } of pose.legs) {
    const thigh = part(pose.seat, knee, 'leg', trunk)
    const calf = part(knee, foot, 'leg', thigh)
    part(foot, { x: foot.x + 9, y: foot.y }, 'foot', calf)
  }
  return limbs
}
