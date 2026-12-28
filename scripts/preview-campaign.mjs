// One browser, production renderer, no solution drawing during capture.
import { chromium } from 'playwright'
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'

const origin = process.env.RIDE_URL ?? 'http://127.0.0.1:5173/'
const output = 'qa-local/phase-3c'
const numbers = [1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 100]
const read = (f) => JSON.parse(readFileSync(f, 'utf8'))
const names = {
  alpine: 'Alpine Mountains',
  rooftops: 'European Rooftops',
  pine: 'Pine Forest',
  desert: 'Desert Canyons',
  moonlit: 'Moonlit Mountains',
}
mkdirSync(output, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 180))
  })
  page.setDefaultTimeout(12000)
  const samples = []
  for (const n of numbers) {
    const number = String(n).padStart(3, '0')
    const level = read('src/levels/level-' + number + '.json')
    const path = output + '/' + number + '.png'
    if (!existsSync(path) || process.argv.includes(number)) {
      await page.goto(origin + '?preview=' + n)
      await page.waitForFunction(
        (wait) => {
          const state = window.__rideQA?.()
          return state?.state === 'ready' && state.environment && state.entry === 1 && state.intro > wait
        },
        level.dialogue?.intro?.length ? 5.25 : 1.18,
      )
      await page.evaluate(() => document.fonts.ready)
      const state = await page.evaluate(() => window.__rideQA())
      assert.equal(state.level, level.id)
      assert.equal(state.environment, level.environment)
      assert.ok(state.preview && !state.canUndo && !state.roads.length && !state.result)
      assert.equal(await page.locator('#level-number').innerText(), 'Level ' + n)
      assert.ok(await page.locator('#ride').isVisible())
      await page.screenshot({ path })
      console.log(number, state.environment)
    }
    const o = level.objectives ?? {}
    const tags = [
      o.checkpoints?.length ? 'Portal × ' + o.checkpoints.length : '',
      o.requiredBricks?.length ? 'Contact' : '',
      o.jumpTargets?.length ? 'Jump' : '',
      level.inkLimit ? 'Ink ' + level.inkLimit : '',
    ].filter(Boolean)
    samples.push({
      number,
      env: names[level.environment],
      template: level.template,
      difficulty: level.difficulty,
      label: tags.join('   ·   ') || 'Free route',
      image: 'data:image/png;base64,' + readFileSync(path).toString('base64'),
    })
  }
  if (page.url() === 'about:blank') await page.goto(origin + '?preview=100')
  const images = await page.evaluate(async (samples) => {
    const title = 'italic 700 102px "Barlow Condensed"',
      heading = 'italic 700 58px "Barlow Condensed"',
      note = '700 34px Nunito'
    await Promise.all([title, heading, note].map((f) => document.fonts.load(f)))
    const sheet = document.createElement('canvas')
    sheet.width = 5400
    sheet.height = 4502
    const c = sheet.getContext('2d')
    const ink = '#17253a',
      red = '#ca372d',
      muted = '#415b73'
    c.fillStyle = '#e8eef1'
    c.fillRect(0, 0, sheet.width, sheet.height)
    const text = (s, x, y, font, color, align = 'left') => {
      c.fillStyle = color
      c.textAlign = align
      c.font = font
      c.fillText(s, x, y)
    }
    text('Sketch a Ride', 68, 124, title, ink)
    c.beginPath()
    c.moveTo(68 + c.measureText('Sketch a ').width, 157)
    c.quadraticCurveTo(477, 132, 68 + c.measureText('Sketch a Ride').width, 144)
    c.lineWidth = 9
    c.strokeStyle = '#ef4035'
    c.lineCap = 'round'
    c.stroke()
    text('Campaign review', 5332, 94, heading, ink, 'right')
    text('PHASE 3C     /     20 OF 100 LEVELS', 5332, 148, note, muted, 'right')
    c.fillStyle = '#a6b6c1'
    c.fillRect(68, 185, 5264, 3)
    for (const [i, s] of samples.entries()) {
      const x = 68 + (i % 4) * 1328,
        y = 306 + Math.floor(i / 4) * 849
      const image = new Image()
      image.src = s.image
      await image.decode()
      if (image.naturalWidth !== 1280 || image.naturalHeight !== 720) throw Error('Wrong dimensions')
      text(s.number, x, y - 25, heading, red)
      text(s.env, x + 109, y - 25, heading, ink)
      const detail = s.label + '   /   ' + s.difficulty + '/5'
      c.font = heading
      const room = 1280 - 109 - c.measureText(s.env).width - 42
      c.font = note
      const size = Math.min(34, Math.floor((34 * room) / c.measureText(detail).width))
      text(detail, x + 1280, y - 27, '700 ' + size + 'px Nunito', muted, 'right')
      c.fillStyle = '#bbcad4'
      c.fillRect(x + 3, y + 6, 1280, 720)
      c.drawImage(image, x, y)
      c.lineWidth = 2
      c.strokeStyle = '#93a4b0'
      c.strokeRect(x - 1, y - 1, 1282, 722)
    }
    const small = document.createElement('canvas')
    small.width = 1800
    small.height = Math.round(sheet.height / 3)
    const mini = small.getContext('2d')
    mini.imageSmoothingQuality = 'high'
    mini.drawImage(sheet, 0, 0, small.width, small.height)
    return [sheet, small].map((s) => s.toDataURL('image/jpeg', 0.95).split(',')[1])
  }, samples)
  for (const [index, name] of ['Campaign', 'Campaign-small'].entries())
    writeFileSync(output + '/' + name + '.jpg', Buffer.from(images[index], 'base64'))
  console.log('20 previews. Sheet ready.')
  if (process.argv.includes('--play')) {
    async function drawWin(id) {
      const { input } = read('qa-local/campaign/' + id + '.json')
      for (const stroke of input) {
        for (const [i, p] of stroke.entries()) {
          await page.mouse.move(p.x, p.y)
          if (!i) await page.mouse.down()
        }
        await page.mouse.up()
      }
      await page.locator('#ride').click()
      await page.waitForFunction(() => window.__rideQA().result)
      const result = await page.evaluate(() => window.__rideQA())
      console.log('Browser', id, result.result, result.time)
      assert.equal(result.result, 'win')
    }
    await drawWin('ride-100')
    assert.equal(await page.evaluate(() => localStorage.getItem('sketch-a-ride:progress')), null)
    await page.goto(origin)
    await page.waitForFunction(() => window.__rideQA?.().state === 'ready')
    await page.locator('#levels').click()
    assert.equal(await page.locator('#level-list button').count(), 100)
    assert.equal(await page.locator('#level-list button:disabled').count(), 99)
    await page.locator('#close-levels').click()
    await drawWin('first-bridge')
    await page.locator('#next').click()
    await page.waitForFunction(() => window.__rideQA().level === 'ride-002')
    assert.equal(await page.evaluate(() => window.__rideQA().roads.length), 0)
    await page.reload()
    await page.waitForFunction(() => window.__rideQA?.().level === 'ride-002')
    console.log('Preview isolated, 100 tiles, unlock, next, reset and resume passed.')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
