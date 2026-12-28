import { expect, it } from 'vitest'
import { catalog } from '../../src/levels/catalog'
import { Progression, parts, rules, saveKey } from '../../src/core/economy'
import { LevelManager } from '../../src/levels/manager'
import { Notebook } from '../../src/drawing/roads'

function storage(completed = 0) {
  let value: string | null = completed
    ? JSON.stringify({ version: 1, completed: catalog.slice(0, completed).map((l) => l.id) })
    : null
  return {
    getItem: () => value,
    setItem: (key: string, s: string) => {
      expect(key).toBe(saveKey)
      value = s
    },
  }
}
const id = catalog[0].id
const limited = catalog[10]
const audio = { play() {} }

it('migrates consecutive old IDs once and keeps both independent bonuses open', () => {
  const db = storage()
  db.setItem(saveKey, JSON.stringify({ version: 1, completed: [id, id, 'missing', catalog[2].id] }))
  const p = new Progression(catalog, db)
  expect(p.latest.number).toBe(2)
  expect(p.wallet).toBe(20)
  expect(new Progression(catalog, db).wallet).toBe(20)
  expect(p.complete(id, true).total).toBe(10)
  expect(p.complete(id, true, true).total).toBe(5)
  expect(new Progression(catalog, db).complete(id, true, true).total).toBe(0)
  expect(p.wallet).toBe(35)
  expect(p.count).toBe(1)
})

it('banks at most 35, never pays a skip and never reissues a spent coin', () => {
  const db = storage()
  const p = new Progression(catalog, db)
  expect(p.wallet).toBe(0)
  expect(p.complete(catalog[2].id, true, true).total).toBe(0)
  for (const l of catalog) {
    expect(p.complete(l.id, true, true).total).toBe(35)
    expect(p.complete(l.id, true, true).total).toBe(0)
  }
  expect(p.wallet).toBe(3500)
  expect(p.equip('bike', 1, 250)).toBe(true)
  const restored = new Progression(catalog, db)
  expect(restored.count).toBe(100)
  expect(restored.complete(id, true, true).total).toBe(0)
  expect(restored.wallet).toBe(3250)
})

it('prices from the original allowance, preserves spent ink and expires only on the matching clear', () => {
  const db = storage(95),
    p = new Progression(catalog, db),
    l = catalog[94]
  const book = new Notebook([], l.inkLimit)
  book.begin({ x: 0, y: 10 })
  book.finish({ x: 900, y: 10 })
  expect(book.remaining).toBeCloseTo(0)
  expect(p.buyInk(l.id, 25, 60)).toBe(true)
  book.limit = p.capacity(l)
  expect(book.remaining).toBeCloseTo(185)
  expect(p.buyInk(l.id, 25, 60)).toBe(false)
  expect(p.buyInk(l.id, 50, 100)).toBe(false)
  expect(p.buyInk(l.id, 50, 40)).toBe(true)
  expect(p.buyInk(l.id, 50, 40)).toBe(false)
  expect(p.wallet).toBe(1800)
  book.limit = p.capacity(l)
  expect(book.remaining).toBeCloseTo(370)
  book.clear()
  expect(book.remaining).toBe(1110)
  book.undo()
  expect(book.remaining).toBeCloseTo(370)
  p.complete(id)
  const q = new Progression(catalog, db)
  expect(q.capacity(l)).toBe(1110)
  q.complete(l.id)
  expect(new Progression(catalog, db).capacity(l)).toBe(740)
})

it('keeps a boost on level switch, reload, Edit and Retry and never spends for an unlimited level', () => {
  const db = storage(10)
  const p = new Progression(catalog, db)
  expect(p.buyInk(id, 25, 60)).toBe(false)
  expect(p.buyInk(limited.id, 50, 100)).toBe(true)
  const session = new LevelManager(catalog, audio, undefined, db)
  const limit = limited.inkLimit! * 1.5
  expect(session.game.book.limit).toBe(limit)
  session.load(id)
  session.load(limited.id)
  session.game.start()
  for (let i = 0; i < 900 && session.game.state === 'riding'; i++) session.step()
  expect(session.game.state).toBe('crashing')
  session.game.start()
  for (let i = 0; i < 37; i++) session.step()
  expect(session.game.canDraw).toBe(true)
  session.game.edit()
  expect(session.game.book.limit).toBe(limit)
  expect(session.progress.wallet).toBe(100)
})

it('persists permanent colors and equips owned and original colors for free', () => {
  const db = storage(100),
    p = new Progression(catalog, db)
  for (const part of parts) {
    const price = rules.colors[part].costPerColor
    expect(p.equip(part, 1, price)).toBe(true)
    expect(p.equip(part, 1, price)).toBe(false)
    expect(p.equip(part, 2, price)).toBe(true)
    expect(p.equip(part, 0, 0)).toBe(true)
    expect(p.equip(part, 1, 0)).toBe(true)
  }
  const q = new Progression(catalog, db)
  expect(q.wallet).toBe(800)
  expect(q.equipped).toEqual({ scarf: 1, helmet: 1, bike: 1 })
  for (const part of parts) expect(q.owns(part, 2)).toBe(true)
})

it('rejects stale prices and balances, blocked writes, invalid selections and overdrafts', () => {
  const db = storage(10)
  const p = new Progression(catalog, db),
    other = new Progression(catalog, db)
  expect(p.equip('bike', 2, 250)).toBe(false)
  expect(p.equip('scarf', 9, 0)).toBe(false)
  expect(p.equip('scarf', 2, -1)).toBe(false)
  expect(p.buyInk(limited.id, 25, 60)).toBe(true)
  expect(other.buyInk(limited.id, 25, 60)).toBe(false)
  expect(other.wallet).toBe(140)
  expect(other.equip('scarf', 2, 150)).toBe(false)
  const blocked = new Progression(catalog, {
    getItem: db.getItem,
    setItem() {
      throw Error('quota')
    },
  })
  expect(blocked.buyInk(limited.id, 50, 40)).toBe(false)
  expect(blocked.wallet).toBe(140)
  expect(blocked.tier(limited.id)).toBe(25)
  expect(new Progression(catalog, db).wallet).toBe(140)
})

it('matches the six rollout groups and keeps all collectible and level identities unique', () => {
  expect(catalog).toHaveLength(100)
  expect(new Set(catalog.map((l) => l.id)).size).toBe(100)
  expect(catalog.every((l) => !!l.coin)).toBe(true)
  for (const {
    range: [lo, hi],
    count,
  } of rules.ink.rolloutTargets)
    expect(catalog.slice(lo - 1, hi).filter((l) => l.inkLimit)).toHaveLength(count)
  expect(limited.inkLimit).toBeGreaterThan(0)
})
