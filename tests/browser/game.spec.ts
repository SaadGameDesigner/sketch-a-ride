import { test as base, expect, type Page } from '@playwright/test'
import {
  a,
  b,
  c,
  d,
  e,
  f,
  continuous,
  curved,
  gaps,
  partial,
  disconnected,
  under,
  ramp,
  valley,
} from '../routes'
import { point as p, type Point } from '../../src/core/math'
import { loadLevel } from '../../src/levels/level'
import bridge from '../../src/levels/level-001.json'

declare global {
  interface Window {
    __rideQA: () => {
      state: string
      roads: Point[][]
      bodies: number
      joints: number
      time: number
      frame: Point
      sound: boolean
      entry: number
      exit: number
      grounded: number
      reason?: string
      crashTime: number
      intro: number
    }
  }
}
const test = base.extend<{ cleanPage: void }>({
  cleanPage: [
    async ({ page }, use) => {
      const errors: string[] = []
      page.on('pageerror', (err) => errors.push(err.message))
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text())
      })
      await use()
      expect(errors).toEqual([])
    },
    { auto: true },
  ],
})
async function checkPencil(page: Page) {
  const cursor = await page.locator('main > canvas').evaluate(async (canvas) => {
    const style = getComputedStyle(canvas).cursor
    const image = new Image()
    image.src = style.split('"')[1]
    await image.decode()
    return {
      hotspot: style.slice(style.lastIndexOf(')') + 1).trim(),
      width: image.naturalWidth,
      height: image.naturalHeight,
    }
  })
  expect(cursor).toEqual({ hotspot: '2 29, auto', width: 32, height: 32 })
}
async function open(page: Page) {
  // These physics fixtures target the original two-block layout.
  await page.goto('/?preview=3')
  await page.waitForFunction(() => !!window.__rideQA && window.__rideQA().state === 'ready')
  await page.evaluate(() => document.fonts.ready)
}
function screen(page: Page, q: Point) {
  const { width, height } = page.viewportSize()!
  const s = Math.min(width / 1280, height / 720)
  return p(width / 2 + (q.x - 640) * s, height / 2 + (q.y - 360) * s)
}
async function draw(page: Page, roads: Point[][]) {
  for (const points of roads) {
    const start = screen(page, points[0])
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    for (const q of points.slice(1)) {
      const dest = screen(page, q)
      await page.mouse.move(dest.x, dest.y, { steps: points.length > 12 ? 1 : 4 })
    }
    await page.mouse.up()
  }
  await page.mouse.move(8, 8)
}
const qa = (page: Page) => page.evaluate(() => window.__rideQA())
async function state(page: Page, name: string) {
  await page.waitForFunction((s) => window.__rideQA().state === s, name, { timeout: 7500 })
}
const capture = async (page: Page, name: string) => {
  await page.screenshot({ path: 'qa-local/' + name + '.png', animations: 'disabled' })
}
async function verifyEntrance(page: Page, name: string, roads: Point[][]) {
  await state(page, 'entering')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.waitForFunction(() => window.__rideQA().entry >= 0.41)
  const entrance = await qa(page)
  expect(entrance.entry).toBeLessThan(1)
  expect(entrance.bodies).toBe(0)
  expect(entrance.joints).toBe(0)
  expect(entrance.roads).toEqual(roads)
  await capture(page, name + '-entrance')
  if (name === 'retry') {
    await expect(page.locator('#stop')).toBeHidden()
    await state(page, 'ready')
    expect((await qa(page)).bodies).toBe(0)
    await page.getByRole('button', { name: 'Ride', exact: true }).click()
  } else {
    await page.keyboard.press('Space')
    await page.mouse.click(400, 240, { button: 'right' })
    expect((await qa(page)).entry).toBeGreaterThanOrEqual(entrance.entry)
  }
  await state(page, 'riding')
  const next = await qa(page)
  expect(next.bodies).toBe(4)
  expect(next.joints).toBe(2)
  expect(next.roads).toEqual(roads)
}
async function start(page: Page, control: string) {
  if (control === 'Space') await page.keyboard.press('Space')
  else if (control === 'right') await page.mouse.click(260, 160, { button: 'right' })
  else await page.locator('#ride').click()
}

test('pencil draws from its tip and the opening animation is immediately playable', async ({ page }) => {
  await page.goto('/')
  await page.locator('#play').click()
  await page.waitForFunction(() => window.__rideQA?.().entry > 0.32)
  expect((await qa(page)).state).toBe('intro')
  await capture(page, 'leave-blue')
  await checkPencil(page)
  await draw(page, [[p(350, 312), p(476, 300)]])
  const [line] = (await qa(page)).roads
  expect(line[0]).toEqual(p(350, 312))
  expect(line.at(-1)).toEqual(p(476, 300))
  await start(page, 'Space')
  await state(page, 'riding')
  await expect(page.locator('main > canvas')).toHaveCSS('cursor', 'default')
  await page.locator('#stop').click()
  await checkPencil(page)
})
test('01, 02, 18, 22 | no route guide, mute persists, fall is natural', async ({ page }) => {
  await open(page)
  expect((await qa(page)).roads).toHaveLength(0)
  await capture(page, 'initial')
  await page.locator('#sound').click()
  expect((await qa(page)).sound).toBe(false)
  await open(page)
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false')
  await page.locator('#sound').click()
  expect((await qa(page)).sound).toBe(true)
  await page.keyboard.press('h')
  await expect(page.locator('#hint')).toHaveCount(0)
  expect(await qa(page)).not.toHaveProperty('hint')
  expect((await qa(page)).roads).toHaveLength(0)
  await start(page, 'Ride')
  await state(page, 'crashing')
  const after = await qa(page)
  expect(after.reason).toBe('AHHH!')
  expect(after.frame.y).toBeGreaterThan(670)
  await state(page, 'crashed')
  await page.locator('#edit').click()
  expect((await qa(page)).bodies).toBe(0)
})

test('03, 04, 19, 20 | each control starts each route exactly once', async ({ page }) => {
  await open(page)
  for (const route of [[], partial, disconnected, gaps]) {
    await page.keyboard.press('r')
    await draw(page, route)
    for (const control of ['Ride', 'right', 'Space']) {
      await expect(page.locator('#ride')).toBeEnabled()
      expect((await qa(page)).state).toBe('ready')
      await start(page, control)
      await state(page, 'riding')
      await page.waitForFunction(() => window.__rideQA().time > 0.13)
      const now = await qa(page)
      expect(now.bodies).toBe(4)
      expect(now.joints).toBe(2)
      await page.keyboard.press('Space')
      expect((await qa(page)).time).toBeGreaterThanOrEqual(now.time)
      await page.locator('#stop').click()
      await state(page, 'ready')
    }
  }
})
test('05, 06, 25 | three gaps reach the physical goal, then Replay', async ({ page }) => {
  await open(page)
  await draw(page, gaps)
  expect((await qa(page)).roads).toHaveLength(3)
  await capture(page, 'complete')
  await start(page, 'Ride')
  await page.waitForFunction(() => window.__rideQA().time > 1.12)
  await capture(page, 'riding')
  await state(page, 'victory')
  const end = await qa(page)
  expect(end.frame.x).toBeGreaterThan(1120)
  expect(end.time).toBeGreaterThan(2.5)
  expect(end.time).toBeLessThan(3)
  await page.waitForFunction(() => window.__rideQA().exit >= 0.36)
  await capture(page, 'enter-gold')
  await page.waitForFunction(() => window.__rideQA().exit === 1)
  await expect(page.getByRole('dialog', { name: 'You Win!' })).toBeVisible()
  await capture(page, 'victory')
  expect((await qa(page)).frame).toEqual(end.frame)
  await page.keyboard.press('h')
  expect((await qa(page)).state).toBe('victory')
  await page.getByRole('button', { name: 'Replay' }).click()
  await verifyEntrance(page, 'replay', end.roads)
  await state(page, 'victory')
  await expect(page.getByRole('dialog', { name: 'You Win!' })).toBeVisible()
})
test('07, 08 | continuous and curved roads win', async ({ page }) => {
  await open(page)
  await draw(page, continuous)
  expect((await qa(page)).roads).toHaveLength(5)
  await start(page, 'Space')
  await state(page, 'victory')
  await page.locator('#edit').click()
  await page.locator('#clear').click()
  await draw(page, curved)
  await start(page, 'right')
  await state(page, 'victory')
})
test('09, 10, 12 | wide screen shortcut under first platform', async ({ page }) => {
  await page.setViewportSize({ width: 1917, height: 877 })
  await open(page)
  await draw(page, under(525))
  await capture(page, 'under')
  await start(page, 'Ride')
  await page.waitForFunction(() => window.__rideQA().frame.x > 483)
  expect((await qa(page)).frame.y).toBeGreaterThan(467)
  await capture(page, 'under-riding')
  await state(page, 'victory')
})
test('11, 14 | low ceiling releases ragdoll and retry keeps ink', async ({ page }) => {
  await open(page)
  await draw(page, under(490))
  const before = await qa(page)
  await start(page, 'Space')
  await state(page, 'crashing')
  expect((await qa(page)).reason).toBe('BONK!')
  expect((await qa(page)).bodies).toBeGreaterThan(4)
  await page.waitForFunction(() => window.__rideQA().crashTime > 0.16)
  await capture(page, 'crash')
  await expect(page.getByRole('dialog', { name: 'You Lose!' })).toBeVisible()
  await capture(page, 'loss')
  await page.getByRole('button', { name: 'Retry' }).click()
  await verifyEntrance(page, 'retry', before.roads)
  expect((await qa(page)).roads).toEqual(before.roads)
  expect((await qa(page)).bodies).toBe(4)
  await state(page, 'crashed')
  await page.locator('#edit').click()
  expect((await qa(page)).roads).toEqual(before.roads)
})
test('13 | steep ramp: contact breaks, rider leaves the ground', async ({ page }) => {
  await open(page)
  await draw(page, ramp)
  await start(page, 'Ride')
  await page.waitForFunction(() => window.__rideQA().grounded === 0 && window.__rideQA().frame.y < 330)
  await capture(page, 'jump')
})
test('15, 16, 17 | replace one road, undo and clear', async ({ page }) => {
  await open(page)
  await draw(page, gaps)
  const before = (await qa(page)).roads
  await page.mouse.click((c.x + d.x) / 2, (c.y + d.y) / 2)
  await state(page, 'editing')
  await capture(page, 'edit')
  await page.locator('#erase').click()
  expect((await qa(page)).roads).toEqual([before[0], before[2]])
  await draw(page, [[c, p(651, 448), d]])
  expect((await qa(page)).roads).toHaveLength(3)
  await page.keyboard.press('Control+z')
  await page.locator('#undo').click()
  expect((await qa(page)).roads).toEqual(before)
  await page.locator('#clear').click()
  expect((await qa(page)).roads).toHaveLength(0)
  await page.keyboard.press('Control+z')
  expect((await qa(page)).roads).toEqual(before)
})
test('21 | ten real crash and retry cycles discard all prior joints and bodies', async ({ page }) => {
  await open(page)
  await draw(page, partial)
  await start(page, 'Ride')
  for (let i = 0; i < 10; i++) {
    await state(page, 'crashing')
    expect((await qa(page)).bodies).toBe(16)
    await start(page, i % 2 ? 'Space' : 'right')
    await state(page, 'entering')
    expect((await qa(page)).bodies).toBe(0)
    await state(page, 'ready')
    await start(page, 'Ride')
    await state(page, 'riding')
    expect((await qa(page)).bodies).toBe(4)
    expect((await qa(page)).joints).toBe(2)
    expect((await qa(page)).roads).toHaveLength(1)
  }
})
test('23 | repeated resize keeps pointer mapping and road geometry', async ({ page }) => {
  await open(page)
  for (const [width, height] of [
    [800, 450],
    [1366, 768],
    [1920, 1080],
    [1917, 877],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(130)
    await page.keyboard.press('r')
    await draw(page, [
      [a, b],
      [e, f],
    ])
    const roads = (await qa(page)).roads
    expect([roads[0][0], roads[0].at(-1), roads[1][0], roads[1].at(-1)]).toEqual([a, b, e, f])
    await capture(page, 'size-' + width)
  }
})
test('start while still holding the drawing pointer and allow further drawing after stop', async ({
  page,
}) => {
  await open(page)
  await page.mouse.move(a.x, a.y)
  await page.mouse.down()
  await page.mouse.move(b.x, b.y, { steps: 5 })
  await state(page, 'drawing')
  await page.keyboard.press('Space')
  await page.mouse.up()
  await state(page, 'riding')
  expect((await qa(page)).roads).toHaveLength(1)
  await page.locator('#stop').click()
  await draw(page, [[c, d]])
  expect((await qa(page)).roads).toHaveLength(2)
})

test.describe('touch', () => {
  test.use({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  })
  test('24 | landscape touch, DPR 2, three sections and victory', async ({ page }) => {
    await open(page)
    const session = await page.context().newCDPSession(page)
    for (const [from, to] of gaps) {
      const a = screen(page, from),
        b = screen(page, to)
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] })
      for (let i = 1; i <= 12; i++) {
        const q = p(a.x + ((b.x - a.x) * i) / 12, a.y + ((b.y - a.y) * i) / 12)
        await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [q] })
      }
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    }
    expect((await qa(page)).roads).toHaveLength(3)
    await capture(page, 'touch')
    await page.locator('#ride').tap()
    await state(page, 'victory')
    const dialog = page.getByRole('dialog', { name: 'You Win!' })
    await expect(dialog).toBeVisible()
    await capture(page, 'touch-win')
    await dialog.getByRole('button', { name: 'Replay' }).tap()
    await state(page, 'entering')
    await page.locator('#stop').tap()
    await state(page, 'ready')
    await page.locator('#clear').tap()
    await page.locator('#ride').tap()
    await expect(page.getByRole('dialog', { name: 'You Lose!' })).toBeVisible()
    await capture(page, 'touch-loss')
    await page.getByRole('button', { name: 'Retry' }).tap()
    await state(page, 'entering')
    await state(page, 'ready')
    await page.locator('#ride').tap()
    await state(page, 'riding')
  })
})
test('26–28 | preview runs the built game without a test interface or external requests', async ({
  page,
}) => {
  const urls: string[] = []
  page.on('request', (req) => urls.push(req.url()))
  await page.goto('http://127.0.0.1:4180/')
  await page.locator('#play').click()
  expect(await page.evaluate(() => typeof window.__rideQA)).toBe('undefined')
  await checkPencil(page)
  await expect(page.locator('#game .top button')).toHaveCount(3)
  await draw(page, [loadLevel(bridge).markers])
  await start(page, 'Ride')
  await expect(page.getByRole('button', { name: 'Replay' })).toBeVisible()
  expect(
    urls.every((url) => url.startsWith('http://127.0.0.1:4180/') && !url.includes('design-brief')),
  ).toBe(true)
})
test('reference valley needs helmet room and stays editable at original depth', async ({ page }) => {
  await page.setViewportSize({ width: 1917, height: 877 })
  await open(page)
  await draw(page, valley(491))
  await capture(page, 'reference-route')
  await start(page, 'Ride')
  await state(page, 'crashed')
  expect((await qa(page)).reason).toBe('BONK!')
  await page.keyboard.press('r')
  await draw(page, valley(533))
  await capture(page, 'deep-valley')
  await start(page, 'Space')
  await state(page, 'victory')
})
test('one elevated shortcut clears both optional blocks', async ({ page }) => {
  await open(page)
  await draw(page, [[a, p(350, 378), p(520, 345), p(860, 355), f]])
  expect((await qa(page)).roads).toHaveLength(1)
  await start(page, 'Ride')
  await state(page, 'victory')
})
test('stylus uses capture, cancellation leaves no stale stroke, and right button works mid-stroke', async ({
  page,
}) => {
  await open(page)
  const session = await page.context().newCDPSession(page)
  const pen = async (type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', at: Point) => {
    await session.send('Input.dispatchMouseEvent', {
      type,
      ...at,
      button: 'left',
      buttons: type === 'mouseReleased' ? 0 : 1,
      pointerType: 'pen',
    })
  }
  await pen('mousePressed', a)
  await pen('mouseMoved', b)
  await pen('mouseReleased', b)
  await state(page, 'ready')
  expect((await qa(page)).roads).toHaveLength(1)
  await page.mouse.move(c.x, c.y)
  await page.mouse.down()
  await page.mouse.move(d.x, d.y)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  expect((await qa(page)).roads).toHaveLength(1)
  await page.mouse.move(c.x, c.y)
  await page.mouse.down()
  await page.mouse.move(d.x, d.y)
  await page.mouse.down({ button: 'right' })
  await page.mouse.up({ button: 'right' })
  await page.mouse.up()
  await state(page, 'riding')
  expect((await qa(page)).roads).toHaveLength(2)
})
