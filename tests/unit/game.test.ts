import { expect, it } from 'vitest'
import { Game } from '../../src/core/game'
import { migrated as one } from '../fixtures/legacy'
import { a, b, gaps } from '../routes'

function session() {
  const cues: string[] = []
  const game = new Game(one, {
    play: (cue) => {
      cues.push(cue)
    },
  })
  return { game, cues }
}

it('shows a failure comment only on the corresponding edit, never after a later win', () => {
  const { game, cues } = session()
  game.start()
  for (let i = 0; i < 300; i++) game.step()
  expect(game.state).toBe('crashed')
  game.edit()
  expect(one.dialogue.fail).toContain(game.speech)
  for (const [from, to] of gaps) {
    game.begin(from, true, 15)
    game.book.finish(to)
  }
  expect(game.speech).toBe('')
  game.start()
  for (let i = 0; i < 400; i++) game.step()
  expect(game.state).toBe('victory')
  expect(one.dialogue.win).toContain(game.speech)
  expect(cues.filter((c) => c === 'portal.gold')).toHaveLength(1)
  expect(cues.filter((c) => c === 'bike.bell')).toHaveLength(2)
  expect(cues.filter((c) => c === 'crash.fall')).toHaveLength(1)
  game.edit()
  expect(game.speech).toBe('')
  expect(game.ride).toBeUndefined()
})

it('allows drawing during the entrance and immediate start without waiting for animation', () => {
  const { game } = session()
  expect(game.entry).toBe(0)
  for (let i = 0; i < 45; i++) game.step()
  expect(game.state).toBe('intro')
  game.begin(a, true, 15)
  game.book.finish(b)
  expect(game.entry).toBeLessThan(1)
  game.start()
  expect(game.entry).toBe(1)
  expect(game.state).toBe('riding')
  expect(game.book.roads).toHaveLength(1)
})
it('only starts the exit after physical victory and clears it on replay', () => {
  const { game, cues } = session()
  for (const [from, to] of gaps) {
    game.begin(from, true, 15)
    game.book.finish(to)
  }
  game.start()
  for (let i = 0; i < 400 && game.state === 'riding'; i++) {
    expect(game.exit).toBe(0)
    game.step()
  }
  expect(game.state).toBe('victory')
  const atGate = game.ride!.frame
  for (let i = 0; i < 50; i++) game.step()
  expect(game.exit).toBeGreaterThan(0)
  expect(game.exit).toBeLessThan(1)
  expect(game.result).toBeUndefined()
  for (let i = 0; i < 100; i++) game.step()
  expect(game.exit).toBe(1)
  expect(game.result).toBe('win')
  expect(game.ride!.frame).toEqual(atGate)
  expect(cues.filter((c) => c === 'portal.gold')).toHaveLength(1)
  game.start()
  expect(game.state).toBe('entering')
  expect(game.entry).toBe(0)
  expect(game.result).toBeUndefined()
  expect(game.exit).toBe(0)
  expect(game.ride).toBeUndefined()
  for (let i = 0; i < 141; i++) game.step()
  expect(game.state).toBe('entering')
  game.step()
  expect(game.state).toBe('riding')
  expect(game.book.roads).toHaveLength(3)
})
it('fast retry preserves ink and waits for Ride before launching', () => {
  const { game, cues } = session()
  game.begin(a, true, 15)
  game.book.finish(b)
  const roads = game.book.roads
  const launch = () => ({
    bike: game.ride!.sample(1),
    velocity: game.ride!.velocity,
    wheels: game.ride!.wheels.map((w) => [w.getLinearVelocity().clone(), w.getAngularVelocity()]),
    rider: game.ride!.posture,
  })
  for (let i = 0; i < 142; i++) game.step()
  game.start()
  const initial = launch()
  for (let i = 0; i < 600 && game.state === 'riding'; i++) game.step()
  expect(game.state).toBe('crashing')
  expect(game.result).toBeUndefined()
  for (let i = 0; i < 125; i++) game.step()
  expect(game.result).toBe('loss')
  game.start()
  for (let i = 0; i < 36; i++) {
    expect(game.entry).toBeCloseTo(i / 36, 8)
    expect(game.canStop).toBe(false)
    game.start()
    game.begin(b, true, 15)
    expect(game.book.drawing).toBe(false)
    expect(game.ride).toBeUndefined()
    game.step()
  }
  expect(cues.filter((cue) => cue === 'portal.retry')).toHaveLength(1)
  expect(game.state).toBe('ready')
  expect(game.canDraw).toBe(true)
  for (let i = 0; i < 120; i++) game.step()
  expect(game.ride).toBeUndefined()
  expect(game.book.roads).toBe(roads)
  game.start()
  expect(game.state).toBe('riding')
  expect(game.book.roads).toBe(roads)
  expect(game.ride?.elapsed).toBe(0)
  expect(launch()).toEqual(initial)
})
it('stopping during portal re-entry cancels launch', () => {
  const { game } = session()
  game.start()
  for (let i = 0; i < 270; i++) game.step()
  game.start()
  for (let i = 0; i < 35; i++) game.step()
  expect(game.state).toBe('entering')
  game.edit()
  for (let i = 0; i < 175; i++) game.step()
  expect(game.state).toBe('ready')
  expect(game.canDraw).toBe(true)
  expect(game.ride).toBeUndefined()
})
