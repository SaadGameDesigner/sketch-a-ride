import { point as p, type Point } from '../core/math'

export type Platform = Point & {
  width: number
  height: number
  angle?: number
  optional?: boolean
  wall?: 'left' | 'right'
}
export type Portal = Point & { rx: number; ry: number }
export interface Level {
  id: number
  platforms: Platform[]
  start: Portal
  goal: Portal
  spawn: Point
  markers: Point[]
  dialogue: Record<'intro' | 'fail' | 'win', string[]>
  checkpoints?: Portal[]
  jumpAreas?: Platform[]
  obstacles?: Platform[]
  inkLimit?: number
  coins?: number
}

// Coordinates measured from the supplied 1917 x 877 gameplay image.
const markers = [p(268, 414), p(456, 378), p(568, 378), p(746, 433), p(856, 433), p(1030, 383)]
const [a, b, c, d, e, f] = markers
export const one: Level = {
  id: 1,
  start: { x: 78, y: 345, rx: 30, ry: 70 },
  spawn: p(195, 392),
  goal: { x: 1152, y: 315, rx: 30, ry: 70 },
  platforms: [
    { x: 0, y: a.y, width: a.x, height: 340, wall: 'left' },
    { ...b, width: c.x - b.x, height: 30, optional: true },
    { ...d, width: e.x - d.x, height: 30, optional: true },
    { ...f, width: 1280 - f.x, height: 340, wall: 'right' },
  ],
  markers,
  dialogue: {
    intro: [
      'Hey! Can you draw me a road?',
      'How am I supposed to get across?',
      "You're good at drawing, right?",
    ],
    fail: [
      'You forgot something!',
      'Maybe a smoother road?',
      'I meant to do that.',
      'Should I be worried?',
    ],
    win: ['We actually did it!', 'You draw. I ride. Perfect team!'],
  },
}
