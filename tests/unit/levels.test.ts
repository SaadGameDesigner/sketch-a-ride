import { expect, it, vi } from 'vitest'
import { campaign } from '../../src/levels/catalog'
import { migrated } from '../fixtures/legacy'
import { loadLevel } from '../../src/levels/level'
import { LevelManager, Progression } from '../../src/levels/manager'
import data from '../fixtures/phase2.json'

const audio = { play() {} }
const storage = () => {
  let value: string | null = null
  return {
    getItem: vi.fn(() => value),
    setItem: vi.fn((_key: string, saved: string) => {
      value = saved
    }),
  }
}
// Reuse the migrated layout in memory, with synthetic IDs only.
const entries = [1, 2, 3].map((number) => ({ ...migrated, id: 'test-' + number, number }))

it('derives the six original pins and rotates brick pins about the center', () => {
  expect(migrated.markers.map(({ x, y }) => [x, y])).toEqual([
    [268, 414],
    [456, 378],
    [568, 378],
    [746, 433],
    [856, 433],
    [1030, 383],
  ])
  const rotated = structuredClone(data)
  rotated.platforms[1].angle = Math.PI / 2
  const brick = loadLevel(rotated)
  expect(brick.markers[1].x).toBeCloseTo(527)
  expect(brick.markers[1].y).toBeCloseTo(337)
  expect(brick.markers[2].y).toBeCloseTo(449)
  expect(migrated.platforms[1].angle).toBe(0)
})

it('rejects malformed configurations and dangling references before play', () => {
  for (const patch of [
    { platforms: data.platforms.slice(1) },
    { start: null },
    { goal: { ...data.goal, ry: 0 } },
    { spawn: { x: 790, y: 392 } },
    { objectives: { requiredBricks: ['missing'] } },
    ...[{ width: 0 }, { angle: NaN }, { id: 'finish' }].map((change) => ({
      platforms: data.platforms.map((b, i) => (i === 1 ? { ...b, ...change } : b)),
    })),
  ])
    expect(() => loadLevel({ ...data, ...patch })).toThrow(/Level alpine-crossing/)
  expect(() => campaign([migrated, migrated])).toThrow(/Duplicate/)
  expect(campaign([entries[2], entries[0]])).toEqual([entries[0]])
})

it('resumes the latest consecutive unlock, blocks skips and allows completed replays', () => {
  const store = storage()
  const session = new LevelManager(entries, audio, undefined, store)
  expect(session.load('test-2')).toBe(false)
  session.progress.complete('test-3')
  expect(session.advance()).toBe(false)
  session.progress.complete('test-1')
  expect(session.advance()).toBe(true)
  expect(session.load('test-3')).toBe(false)
  expect(session.load('test-1')).toBe(true)
  expect(new LevelManager(entries, audio, undefined, store).current.id).toBe('test-2')
  const preview = new LevelManager(entries, audio, entries[0], store)
  preview.progress.complete('test-1')
  expect(preview.next).toBeUndefined()
  expect(store.setItem).toHaveBeenCalledTimes(1)
})

it('handles corrupt, nonsequential and inaccessible saves without unlocking ahead', () => {
  const store = storage()
  for (const value of [
    '{',
    '{"version":1,"completed":["test-2"],"current":"test-3"}',
    '{"version":9,"completed":["test-1"]}',
  ]) {
    store.setItem('', value)
    expect(new Progression(entries, store).latest.id).toBe('test-1')
  }
  const blocked = () => {
    throw Error('blocked')
  }
  const progress = new Progression(entries, { getItem: blocked, setItem: blocked })
  progress.complete('test-1')
  expect(progress.latest.id).toBe('test-2')
})

it('releases the old world and notebook when switching to an unlocked level', () => {
  const levels = new LevelManager(entries, audio, undefined, storage())
  const game = levels.game
  game.begin({ x: 320, y: 200 }, false, 15)
  game.book.finish({ x: 360, y: 240 })
  expect(game.book.canUndo).toBe(true)
  game.start()
  const world = game.ride!.world
  expect(world.getJointCount()).toBe(2)
  levels.progress.complete('test-1')
  expect(levels.advance()).toBe(true)
  expect(world.getBodyCount()).toBe(0)
  expect(world.getJointCount()).toBe(0)
  expect(levels.game.book.roads).toEqual([])
  expect(levels.game.book.canUndo).toBe(false)
  expect(levels.game.entry).toBe(0)
  expect(levels.game.state).toBe('intro')
  expect(levels.game.ride).toBeUndefined()
})
