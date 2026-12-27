import { expect, it } from 'vitest'
import { point as p, segmentDistance } from '../../src/core/math'
import { tuning } from '../../src/core/config'
import { loadLevel } from '../../src/levels/level'
import bridge from '../../src/levels/templates/T01.json'
import { Ride } from '../../src/physics/ride'
import { Notebook } from '../../src/drawing/roads'

function fixture(start: ReturnType<typeof p>, control: ReturnType<typeof p>, end: ReturnType<typeof p>) {
  return loadLevel({
    ...bridge,
    curves: [{ id: 'test-curve', start, control, end, optional: true, thickness: 22 }],
  })
}

it('rolls continuously from snapped ink onto a curved top and back to ink', () => {
  const level = fixture(p(400, 370), p(520, 370), p(640, 420))
  const book = new Notebook(level.markers)
  const top = level.meshes[0].top
  expect(book.nearby(top[Math.floor(top.length / 2)])).toBeUndefined()
  book.begin(level.markers[0])
  book.finish(p(401, 370))
  book.begin(p(641, 420))
  book.finish(p(880, 520))
  const ride = new Ride(level, book.roads)
  const track = [book.roads[0][0], ...top, book.roads[1].at(-1)!]
  let worstGap = 0
  for (let i = 0; i < 360 && ride.status === 'riding' && ride.frame.x < 730; i++) {
    ride.step()
    if (ride.frame.x <= 345) continue
    // Contact pairs can change for a step as the tire rolls across vertices.
    // Measure both tires against the actual surface throughout the transition.
    for (const wheel of ride.sample(1).slice(1)) {
      const radius = Math.min(...track.slice(1).map((b, i) => segmentDistance(wheel, track[i], b)))
      worstGap = Math.max(worstGap, Math.abs(radius - tuning.radius))
    }
  }
  expect(ride.frame.x).toBeGreaterThanOrEqual(730)
  expect(ride.reason).toBeUndefined()
  expect(worstGap).toBeLessThan(0.5)
})

it('contacts the curved underside at the helmet, away from the caps', () => {
  const level = fixture(p(400, 203), p(650, 353), p(900, 203))
  const ride = new Ride(level, [[level.markers[0], p(1030, 370)]])
  for (let i = 0; i < 300 && ride.status === 'riding'; i++) ride.step()
  expect(ride.reason).toBe('BONK!')
  const hit = ride.contactPoint!
  expect(hit.x).toBeGreaterThan(460)
  expect(hit.x).toBeLessThan(650)
  const { bottom } = level.meshes[0]
  expect(Math.min(...bottom.slice(1).map((b, i) => segmentDistance(hit, bottom[i], b)))).toBeLessThan(1)
})

it('uses single ledge boxes, a safe wheel footprint, and real air below both ledges', () => {
  const level = loadLevel(bridge)
  const ride = new Ride(level, [])
  const { x, y } = level.spawn
  const footprint = tuning.base / 2 + tuning.radius
  expect(x - footprint).toBeGreaterThan(level.start.x + level.start.rx)
  expect(x + footprint).toBeLessThan(level.markers[0].x)
  expect(y + tuning.radius).toBe(level.markers[0].y)
  const body = ride.world.getBodyList()
  let count = 0
  for (let item = body; item; item = item.getNext())
    if (item.isStatic()) {
      for (let f = item.getFixtureList(); f; f = f.getNext()) {
        count++
        expect(f.getAABB(0).upperBound.y * tuning.ppm).toBeLessThan(395)
      }
    }
  expect(count).toBe(2)
  ride.step()
  expect(ride.reason).toBeUndefined()
})
