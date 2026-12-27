import { chromium } from 'playwright'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

// Run from the project root with Vite running. Pass e.g. T04 T08 to refresh
// just those layouts. Without arguments, existing shots are preserved.
const output = 'qa-local/templates-r2'
const review = JSON.parse(readFileSync('src/levels/templates/environments.json', 'utf8'))
const environmentNames = {
  alpine: 'Alpine Mountains',
  rooftops: 'European Rooftops',
  pine: 'Pine Forest',
  desert: 'Desert Canyons',
  moonlit: 'Moonlit Mountains',
}
const origin = process.env.RIDE_URL ?? 'http://localhost:5173/'
const requested = new Set(process.argv.slice(2))
const studies = Array.from({ length: 10 }, (_, i) => {
  const id = 'T' + String(i + 1).padStart(2, '0')
  const level = JSON.parse(readFileSync('src/levels/templates/' + id + '.json', 'utf8'))
  const { name, difficultyRange, conceptOnly, plannedCount } = level.design
  assert.equal(level.template, id)
  const left = level.platforms.find((p) => p.ledge === 'left')
  const right = level.platforms.find((p) => p.ledge === 'right')
  const span = right.x - left.x - left.width
  assert.ok(span >= 1280 * 0.7)
  assert.ok(environmentNames[review[id]])
  assert.ok(difficultyRange[0] <= level.difficulty && level.difficulty <= difficultyRange[1])
  return {
    id,
    levelId: level.id,
    name,
    environment: review[id],
    scenery: environmentNames[review[id]],
    span,
    difficultyRange,
    conceptOnly,
    plannedCount,
    path: output + '/' + id + '.png',
  }
})
for (const env of Object.keys(environmentNames))
  assert.equal(studies.filter((s) => s.environment === env).length, 2)
assert.equal(
  studies.reduce((n, s) => n + s.plannedCount, 0),
  100,
)
for (const id of requested)
  assert.ok(
    studies.some((s) => s.id === id),
    'Unknown template ' + id,
  )
mkdirSync(output, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 190))
  })
  page.setDefaultTimeout(6000)
  for (const study of studies) {
    if (existsSync(study.path) && !requested.has(study.id)) continue
    await page.goto(origin + '?preview=' + study.id)
    await page.waitForFunction(
      () =>
        window.__rideQA?.().state === 'ready' &&
        window.__rideQA().entry === 1 &&
        !!window.__rideQA().environment,
    )
    await page.evaluate(() => document.fonts.ready)
    const state = await page.evaluate(() => window.__rideQA())
    assert.equal(state.level, study.levelId)
    assert.equal(state.environment, study.environment)
    assert.equal(state.markers.at(-1).x - state.markers[0].x, study.span)
    assert.ok(state.preview && !state.roads.length && !state.canUndo && !state.result)
    assert.ok(await page.locator('#ride').isVisible())
    await page.screenshot({ path: study.path })
    console.log(study.id, study.name, study.scenery, study.span)
  }
  // Lay out the unmodified PNGs at native resolution, using the game's fonts.
  if (page.url() === 'about:blank') await page.goto(origin + '?preview=T01')
  const sheet = await page.evaluate(
    async (entries) => {
      const title = 'italic 700 94px "Barlow Condensed"'
      const heading = 'italic 700 57px "Barlow Condensed"'
      const note = '700 34px Nunito'
      await Promise.all([title, heading, note].map((font) => document.fonts.load(font)))
      const sheet = document.createElement('canvas')
      sheet.width = 2752
      sheet.height = 4502
      const ctx = sheet.getContext('2d')
      const ink = '#17253a',
        red = '#ce382f',
        muted = '#405b73'
      ctx.fillStyle = '#e8eef1'
      ctx.fillRect(0, 0, sheet.width, sheet.height)
      const text = (s, x, y, font, color, align = 'left') => {
        ctx.fillStyle = color
        ctx.textAlign = align
        ctx.font = font
        ctx.fillText(s, x, y)
      }
      text('Sketch a Ride', 68, 118, title, ink)
      ctx.beginPath()
      ctx.moveTo(68 + ctx.measureText('Sketch a ').width, 140)
      ctx.quadraticCurveTo(445, 124, 68 + ctx.measureText('Sketch a Ride').width, 128)
      ctx.strokeStyle = '#ef4035'
      ctx.lineWidth = 8
      ctx.lineCap = 'round'
      ctx.stroke()
      text('Template review', 2684, 93, heading, ink, 'right')
      text('PHASE 3B    /    REVISION 2', 2684, 147, note, muted, 'right')
      ctx.fillStyle = '#9caebb'
      ctx.fillRect(68, 184, 2616, 2)
      for (const [index, item] of entries.entries()) {
        const x = 68 + (index % 2) * 1336
        const y = 306 + Math.floor(index / 2) * 849
        const image = new Image()
        image.src = item.image
        await image.decode()
        if (image.naturalWidth !== 1280 || image.naturalHeight !== 720)
          throw Error('Wrong preview dimensions')
        text(item.id, x, y - 27, heading, red)
        text(item.name, x + 111, y - 27, heading, ink)
        if (item.conceptOnly) text('CONCEPT ONLY', x + 460, y - 29, '700 30px Nunito', '#7340ad')
        text(
          item.scenery + '   /   ' + item.span + ' px   ·   ' + (item.span / 12.8).toFixed(1) + '%',
          x + 1280,
          y - 29,
          '700 30px Nunito',
          muted,
          'right',
        )
        ctx.fillStyle = '#b3c3cf'
        ctx.fillRect(x + 3, y + 6, 1281, 720)
        ctx.drawImage(image, x, y)
        ctx.lineWidth = 2
        ctx.strokeStyle = '#8395a6'
        ctx.strokeRect(x - 1, y - 1, 1282, 722)
      }
      const small = document.createElement('canvas')
      small.width = 1280
      small.height = Math.round((sheet.height * small.width) / sheet.width)
      const mini = small.getContext('2d')
      mini.imageSmoothingQuality = 'high'
      mini.drawImage(sheet, 0, 0, small.width, small.height)
      return [sheet, small].map((c) => c.toDataURL('image/png').split(',')[1])
    },
    studies.map((item) => ({
      ...item,
      image: 'data:image/png;base64,' + readFileSync(item.path).toString('base64'),
    })),
  )
  writeFileSync(output + '/Template-Review.png', Buffer.from(sheet[0], 'base64'))
  writeFileSync(output + '/Template-Review-small.png', Buffer.from(sheet[1], 'base64'))
  assert.deepEqual(errors, [])
  console.log('10 clean 1280 x 720 views. Contact sheet 2752 x 4502.')
} finally {
  await browser.close()
}
