import { describe, expect, it } from 'vitest'
import { migrated as one } from '../../src/levels/catalog'
import type { Level } from '../../src/levels/level'
import { point as p, transform } from '../../src/core/math'
import { Ride, inside } from '../../src/physics/ride'
import { tuning } from '../../src/core/config'
import { Clock } from '../../src/core/time'
import {
  a,
  b,
  c,
  d,
  e,
  f,
  gaps,
  continuous,
  curved,
  under,
  ramp,
  draw,
  partial,
  disconnected,
} from '../routes'

const shortcut = [[a, p(350, 378), p(520, 345), p(860, 355), f]]
function simulate(path: typeof gaps, level: Level = one, hz = 60) {
  const ride = new Ride(level, draw(path).roads)
  const clock = new Clock()
  const trace: Array<
    typeof ride.frame & { grounded: number; velocity: typeof ride.velocity; landing: number }
  > = []
  for (let i = 0; i < 17 * hz && ride.status === 'riding'; i++) {
    clock.advance(1 / hz, () => {
      if (ride.status !== 'riding') return
      ride.step()
      trace.push({
        ...ride.frame,
        grounded: ride.grounded,
        velocity: ride.velocity,
        landing: ride.landing,
      })
    })
  }
  return { ride, trace }
}

describe('road freedom and collision', () => {
  it.each(
    Object.entries({
      separate: gaps,
      continuous,
      mixed: [
        [a, b, c, d],
        [e, f],
      ],
      curved,
      shortcut,
      underpass: under(525),
      reverse: gaps.map((s) => s.slice().reverse()),
    }),
  )('%s can win', (_, roads) => {
    const { ride } = simulate(roads)
    expect(ride.status).toBe('victory')
    expect(inside(transform(ride.posture.seat, ride.frame), one.goal)).toBe(true)
    expect(ride.elapsed).toBeGreaterThan(2.5)
    expect(ride.elapsed).toBeLessThan(3)
  })
  it('shortcut clears both optional blocks, with identical time if removed', () => {
    const result = simulate(shortcut)
    const noBlocks = simulate(shortcut, { ...one, platforms: one.platforms.filter((q) => !q.optional) })
    expect(result.trace).toEqual(noBlocks.trace)
  })
  it('passes beneath solid stone, landing and climbing safely', () => {
    const { trace } = simulate(under(525))
    expect(trace.some((q) => q.x > 465 && q.x < 548 && q.y > 490)).toBe(true)
    expect(trace.some((q) => q.landing > 0)).toBe(true)
  })
  it('low overhead route actually contacts the helmet', () => {
    const { ride } = simulate(under(490))
    expect(ride.reason).toBe('BONK!')
    expect(ride.contactPoint?.x).toBeCloseTo(b.x, 0)
    expect(ride.contactPoint?.y).toBeGreaterThan(b.y)
  })
  it('detects a helmet touching the underside away from the sides', () => {
    const ceiling = { id: 'ceiling', angle: 0, optional: true, x: 340, y: 283, width: 320, height: 30 }
    const level = { ...one, platforms: [one.platforms[0], ceiling] }
    const { ride } = simulate([[a, p(400, 414), p(560, 388)]], level)
    expect(ride.reason).toBe('BONK!')
    expect(ride.contactPoint?.x).toBeGreaterThan(ceiling.x + 40)
    expect(ride.contactPoint?.x).toBeLessThan(ceiling.x + ceiling.width - 40)
    expect(ride.contactPoint?.y).toBeCloseTo(ceiling.y + ceiling.height, 0)
  })
  it.each(Object.entries({ empty: [], partial, disconnected }))(
    '%s travels then fails physically',
    (_, path) => {
      const { ride, trace } = simulate(path)
      expect(ride.status).toBe('crashing')
      expect(ride.elapsed).toBeGreaterThan(0.5)
      expect(ride.frame.x).toBeGreaterThan(a.x)
      expect(trace.some((q) => q.grounded === 0)).toBe(true)
    },
  )
  it('a missed portal rejects a living rider even after crossing the entire finish platform', () => {
    const { ride } = simulate(gaps, { ...one, goal: { ...one.goal, y: 96 } })
    expect(ride.frame.x).toBeGreaterThan(one.goal.x + one.goal.rx)
    expect(ride.status).toBe('crashing')
  })
  it('a steep ramp can leave the ground, rotate and land', () => {
    const { trace } = simulate(ramp)
    expect(trace.filter((q) => !q.grounded).length).toBeGreaterThan(45)
    expect(trace.some((q) => q.angle < -0.8 && q.velocity.y < -90)).toBe(true)
    expect(trace.some((q) => q.landing > 0)).toBe(true)
  })
  it('an abrupt lip can produce a backward flip', () => {
    const { trace } = simulate([[a, p(338, 414), p(358, 389)]])
    expect(trace.some((q) => !q.grounded && q.angle < -Math.PI)).toBe(true)
  })
  it('a true free fall has no horizontal drive and follows gravity', () => {
    const ride = new Ride({ ...one, platforms: [] }, [])
    for (let i = 0; i < 60; i++) ride.step()
    expect(ride.velocity.x).toBeCloseTo(tuning.initial, 4)
    expect(ride.velocity.y).toBeCloseTo(tuning.gravity / 2, 4)
  })
  it('a flat reference ride stays within half a pixel without wheel bounce', () => {
    const { ride, trace } = simulate([[a, p(1040, 414)]], {
      ...one,
      platforms: [one.platforms[0], { ...one.platforms[3], y: 414 }],
    })
    expect(ride.status).toBe('victory')
    expect(ride.elapsed).toBeCloseTo(2.58, 1)
    expect(Math.max(...trace.map((q) => Math.abs(q.y - 392)))).toBeLessThan(0.5)
    expect(Math.max(...trace.map((q) => Math.abs(q.angle)))).toBeLessThan(0.008)
    expect(trace.at(-1)!.velocity.x).toBeGreaterThan(385)
  })
  it('has a brief hit stop, then 12 independently simulated ragdoll parts', () => {
    const { ride } = simulate(under(490))
    const atImpact = ride.frame
    expect(ride.limbs).toHaveLength(12)
    for (let i = 0; i < 8; i++) ride.step()
    expect(ride.frame).toEqual(atImpact)
    for (let i = 0; i < 120; i++) ride.step()
    expect(ride.frame).not.toEqual(atImpact)
    expect(ride.status).toBe('crashed')
    expect(ride.crashTime).toBeCloseTo(1, 1)
  })
  it('does not stall indefinitely when blocked at the start', () => {
    const { ride } = simulate([], {
      ...one,
      platforms: [
        one.platforms[0],
        { id: 'wall', angle: 0, optional: true, x: 255, y: 350, width: 40, height: 70 },
      ],
    })
    expect(ride.status).toBe('crashing')
    expect(ride.elapsed).toBeLessThan(3)
  })
})
describe('fixed-step consistency', () => {
  it.each([30, 60, 120, 144])('identical simulation at %i Hz', (hz) => {
    for (const roads of [gaps, under(525), ramp, []]) {
      const standard = simulate(roads, one, 120)
      const actual = simulate(roads, one, hz)
      expect(actual.ride.status).toBe(standard.ride.status)
      expect(actual.trace).toEqual(standard.trace)
    }
  })
})
