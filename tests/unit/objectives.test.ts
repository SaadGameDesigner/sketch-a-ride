import { it, expect } from 'vitest'
import type { Fixture } from 'planck'
import { Ride } from '../../src/physics/ride'
import { Game } from '../../src/core/game'
import { loadLevel } from '../../src/levels/level'
import bridge from '../../src/levels/templates/T01.json'
import { inkUsed, Notebook } from '../../src/drawing/roads'
import { Objectives, enters } from '../../src/physics/objectives'

const pads = [400, 820].map((x, i) => ({
  x,
  y: 370,
  id: 'pad' + i,
  width: 100,
  height: 24,
  angle: 0,
  optional: true,
}))
const checkpoints = pads.map(({ x, id }, i) => ({
  x: x + 50,
  y: 314,
  rx: 25,
  ry: 56,
  id: 'gate' + i,
  base: id,
}))
const level = loadLevel({
  ...bridge,
  number: 41,
  environment: 'pine',
  platforms: [bridge.platforms[0], ...pads, bridge.platforms[1]],
  objectives: { checkpoints, ordered: true, requiredBricks: ['pad0'] },
})
const p = (x: number, y = 370) => ({ x, y })

it('requires pad ink plus a living crossing, preserves velocity, resets on retry and replay', () => {
  const cues: string[] = []
  const game = new Game(level, {
    play(cue) {
      cues.push(cue)
    },
  })
  const run = () => {
    for (let i = 0; i < 600 && game.state === 'riding'; i++) game.step()
  }
  game.begin(p(204), true, 15)
  game.book.finish(p(1144))
  game.start()
  const initial = game.ride!
  expect(initial.objectives.active.size).toBe(0)
  game.start()
  expect(game.ride).toBe(initial)
  expect(initial.world.getBodyCount()).toBe(4)
  expect(initial.velocity.x).toBeCloseTo(178)
  run()
  expect(game.state).toBe('victory')
  expect([...initial.objectives.active.keys()]).toEqual(['gate0', 'gate1'])
  expect(cues.filter((c) => c === 'portal.violet')).toHaveLength(2)
  expect(cues.filter((c) => c === 'portal.gold')).toHaveLength(1)
  game.start()
  for (let i = 0; i < 142; i++) game.step()
  expect(initial.world.getBodyCount()).toBe(0)
  expect(game.ride?.objectives.active.size).toBe(0)
  expect(game.state).toBe('riding')
  game.edit()
  game.book.clear()
  game.begin(p(204), true, 15)
  game.book.move(p(335, 305))
  game.book.move(p(955, 305))
  game.book.finish(p(1144))
  game.start()
  run()
  expect(game.state).toBe('missed')
  expect(game.result).toBe('loss')
  expect(game.speech).toContain('pad')
  const ink = game.book.roads
  game.start()
  game.start()
  for (let i = 0; i < 36; i++) game.step()
  expect(game.canDraw).toBe(true)
  expect(game.ride).toBeUndefined()
  expect(game.book.roads).toBe(ink)
})

function contact(obj: Objectives, i: number) {
  const stone = {} as Fixture
  const { x, id, width } = pads[i]
  obj.register(stone, id, [p(x), p(x + width)])
  obj.wheel(stone, p(x + 20), p(0, -1), undefined, 0, x)
}

function connected(ordered: boolean) {
  const road = [p(204), p(1144)]
  const obj = new Objectives({ ...level, objectives: { checkpoints, ordered } }, [road])
  const ink = {} as Fixture
  obj.registerRoad(ink, road)
  pads.forEach(({ x }, i) => {
    obj.support(ink, 0, p(x - 10))
    contact(obj, i)
  })
  return obj
}

it('sweeps fast crossings, respects ordering, and ignores repeated crossings', () => {
  const obj = connected(true)
  obj.traverse(p(750, 310), p(965, 310), 1)
  expect(obj.active.size).toBe(0)
  obj.traverse(p(320, 310), p(990, 310), 2)
  obj.traverse(p(320, 310), p(990, 310), 3)
  expect([...obj.active.values()]).toEqual([2, 2])
  expect(obj.missing).toBe('')
  expect(enters(p(980, 310), p(1250, 310), level.goal)).toBe(true)
  const free = connected(false)
  free.traverse(p(750, 310), p(965, 310), 1)
  expect(free.active.has('gate1')).toBe(true)
})

it('accepts separate snapped approaches and departures, then clears credit on Edit', () => {
  const gates = checkpoints.map((g) => ({ ...g, connection: 'both' as const }))
  const game = new Game({ ...level, objectives: { checkpoints: gates, ordered: true } }, { play() {} })
  for (const [x, y] of [
    [204, 400],
    [500, 820],
    [920, 1144],
  ]) {
    game.begin(p(x), true, 15)
    game.book.finish(p(y))
  }
  game.start()
  for (let i = 0; i < 600 && game.state === 'riding'; i++) game.step()
  expect(game.state).toBe('victory')
  game.edit()
  game.start()
  expect(game.ride!.objectives.active.size).toBe(0)
  expect(game.ride!.objectives.missing).toContain('pad')
})

it.each(['entry', 'exit', 'both'] as const)(
  'requires the configured %s side of the ridden pad',
  (connection) => {
    const gate = { ...checkpoints[0], connection }
    const approach = [p(204), p(400)],
      departure = [p(500), p(800)]
    const obj = new Objectives({ ...level, objectives: { checkpoints: [gate] } }, [approach, departure])
    const left = {} as Fixture,
      right = {} as Fixture
    obj.registerRoad(left, approach)
    obj.registerRoad(right, departure)
    contact(obj, 0)
    obj.support(left, 0, p(210)) // Remote contact on a stroke ending at a pin.
    obj.traverse(p(315, 314), p(480, 314), 1)
    expect(obj.active.size).toBe(0)
    if (connection !== 'exit') obj.support(left, 0, p(390))
    obj.traverse(p(480, 314), p(493, 314), 2)
    expect(obj.active.has(gate.id)).toBe(connection === 'entry')
    obj.support(right, 0, p(512))
    obj.traverse(p(493, 314), p(530, 314), 3)
    expect(obj.active.get(gate.id)).toBe(connection === 'entry' ? 2 : 3)
  },
)

it('ignores detached, crossing and unused ink, including a remote loop on the same chain', () => {
  const loop = [p(355, 355), p(440, 355), p(620, 290), p(300, 260), p(400)]
  const road = [p(375, 320), p(375, 410)]
  const obj = new Objectives(level, [loop, road, [p(350), p(400)]])
  contact(obj, 0)
  for (const path of [loop, road]) {
    const ink = {} as Fixture
    obj.registerRoad(ink, path)
    obj.support(ink, 0, p(375, path === loop ? 355 : 370))
  }
  obj.traverse(p(300, 310), p(520, 310), 1)
  expect(obj.active.size).toBe(0)
})

it.each([
  [5, false],
  [6, true],
  [7, true],
] as const)('requires six consecutive support ticks after a jump (%i)', (ticks, pass) => {
  const ride = new Ride({ ...level, objectives: { jumpTargets: ['pad0'] } }, [])
  const stone = {} as Fixture
  ride.objectives.register(stone, 'pad0', [p(400), p(500)])
  ride.objectives.wheel(stone, p(425), p(0, -1), 300, 0.2, 410)
  for (let i = 0; i < 4; i++) ride['flight'](0)
  ride.grounded = 1
  ride['flight'](0)
  ride.grounded = 2
  for (let i = 0; i < ticks; i++) ride['flight'](0)
  expect(ride.objectives.landed.has('pad0')).toBe(pass)
  ride.dispose()
})

it('rejects a rolled landing, a side collision and an unconnected fly-through', () => {
  const game = new Game({ ...level, objectives: { jumpTargets: ['pad0'] } }, { play() {} })
  game.begin(p(204), true, 15)
  game.book.finish(p(1144))
  game.start()
  for (let i = 0; i < 600 && game.state === 'riding'; i++) game.step()
  expect(game.state).toBe('missed')
  expect(game.speech).toContain('Jump')
  const obj = new Objectives(level, [])
  obj.traverse(p(230, 310), p(980, 310), 1)
  expect(obj.active.size).toBe(0)
  const fixture = game.ride!.wheels[0].getFixtureList()!
  obj.register(fixture, 'pad0', [p(400), p(500)])
  obj.wheel(fixture, p(400), { x: -1, y: 0 }, 300, 0.2, 400)
  expect(obj.touched.size).toBe(0)
})

it('clips only new ink and restores the budget on erase, undo and clear', () => {
  const b = new Notebook([], 110)
  b.begin(p(0))
  b.finish(p(50))
  b.begin(p(60))
  b.finish(p(500))
  expect(inkUsed(b.roads)).toBeCloseTo(110)
  b.select(p(75))
  b.erase()
  expect(b.remaining).toBeCloseTo(60)
  b.undo()
  expect(b.remaining).toBeCloseTo(0)
  b.clear()
  expect(b.remaining).toBe(110)
})
