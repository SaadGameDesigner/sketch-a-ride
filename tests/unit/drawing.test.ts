import { expect, it } from 'vitest'
import { Notebook } from '../../src/drawing/roads'
import { migrated as one } from '../../src/levels/catalog'
import { distance, point as p } from '../../src/core/math'
import { a, b, c, d, draw, continuous, gaps } from '../routes'

it('new drawings are empty, and taps never add a hidden road', () => {
  const s = new Notebook(one.markers)
  s.begin(a)
  s.finish()
  expect(s.roads).toEqual([])
})
it('genuine connections split an editable continuous stroke', () => {
  const book = draw(continuous)
  expect(book.roads).toHaveLength(5)
  const all = book.roads
  book.select(p(508, 378))
  book.erase()
  expect(book.roads).toEqual([all[0], ...all.slice(2)])
  book.undo()
  expect(book.roads).toEqual(all)
  book.undo()
  expect(book.roads).toHaveLength(0)
})
it('underpasses stay exactly where drawn without jumping to markers', () => {
  const book = draw([[p(300, 495), p(645, 495)]])
  expect(book.roads).toHaveLength(1)
  expect(book.roads[0].every((q) => q.y === 495)).toBe(true)
})
it('magnet only attracts nearby points, and Shift can bypass it', () => {
  const start = p(a.x + 10, a.y),
    end = p(b.x - 12, b.y)
  const book = draw([[start, end]])
  expect(book.roads[0][0]).toBe(a)
  expect(book.roads[0].at(-1)).toBe(b)
  book.begin(start, false)
  book.finish(end)
  expect(book.roads[1][0]).toEqual(start)
  expect(book.roads[1].at(-1)).toEqual(end)
})
it('disconnected sections and gaps stay disconnected', () => {
  const book = draw([
    [a, p(335, 390)],
    [p(380, 390), b],
    [c, d],
  ])
  expect(book.roads).toHaveLength(3)
  expect(distance(book.roads[0].at(-1)!, book.roads[1][0])).toBe(45)
})
it('clear and undo preserve geometry without changing neighbors', () => {
  const book = draw(gaps)
  const before = book.roads
  book.clear()
  expect(book.roads).toHaveLength(0)
  book.undo()
  expect(book.roads).toEqual(before)
})
it('long scribbles are compacted without zero-length chain edges', () => {
  const book = new Notebook([])
  book.begin(p(0, 0))
  for (let i = 0; i < 10000; i++)
    book.move(p(i % 200 < 100 ? (i % 100) * 8 : (100 - (i % 100)) * 8, 70 + Math.sin(i * 0.1) * 4))
  book.finish()
  expect(book.roads[0].length).toBeLessThan(4000)
  for (const [i, q] of book.roads[0].entries()) {
    if (i) expect(distance(q, book.roads[0][i - 1])).toBeGreaterThan(0.2)
  }
})
