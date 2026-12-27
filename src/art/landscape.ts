import { ink, paper, WIDTH, HEIGHT } from '../core/config'
import { between, distance } from '../core/math'
import { center, courses, type BrickMesh } from '../levels/stone'
import type { Level, Portal, Environment } from '../levels/level'
import { line, oval, shape, path, random, type Pen } from './pen'
import alpine from './environments/01-alpine.webp'
import rooftops from './environments/02-rooftops.webp'
import pine from './environments/03-pine-forest.webp'
import desert from './environments/04-canyons.webp'
import moonlit from './environments/05-moonlit.webp'

const sources = { alpine, rooftops, pine, desert, moonlit }
const cache = new Map<Environment, Promise<HTMLImageElement>>()
export function loadEnvironment(id: Environment) {
  const cached = cache.get(id)
  if (cached) return cached
  const image = new Image()
  image.src = sources[id]
  const ready = image.decode().then(() => image)
  cache.set(id, ready)
  return ready
}

// Fit the scene height, not the window width. Mirror the sides into any
// spare horizontal space, keeping the central composition and horizon intact.
function scenery(c: Pen, image: HTMLImageElement, margin: number, vertical: number) {
  const h = HEIGHT + 2 * vertical
  const w = (h * image.naturalWidth) / image.naturalHeight
  const extra = Math.max(0, Math.ceil((WIDTH + 2 * margin - w) / 2 / w))
  for (let i = -extra; i <= extra; i++) {
    c.save()
    c.translate(WIDTH / 2 + i * w, HEIGHT + vertical)
    if (i % 2) c.scale(-1, 1)
    c.drawImage(image, -w / 2 - 0.4, -h, w + 0.8, h)
    c.restore()
  }
}

const colors = ['#cdd6e0', '#dbe1e9', '#d5dce5', '#cbd4df', '#dce2e9', '#d6dde5']

function curvedStone(c: Pen, { top, bottom, outline }: BrickMesh) {
  c.save()
  const closed = [...outline, outline[0]]
  c.save()
  c.translate(0, 3)
  path(c, closed, 2, '#17253a18')
  c.restore()
  path(c, closed, 1.9)
  c.fillStyle = colors[1]
  c.fill()

  // Choose keystones by distance along the riding surface. A seam always
  // follows the normal to the matching sample on the bottom edge.
  const run = [0]
  for (let i = 1; i < top.length; i++) run.push(run[i - 1] + distance(top[i - 1], top[i]))
  const length = run.at(-1)!
  const count = Math.max(1, Math.round(length / 44))
  let start = 0
  for (let j = 1; j <= count; j++) {
    let end = start + 1
    while (end < top.length - 1 && (run[end] + run[end + 1]) / 2 < (length * j) / count) end++
    const section = [...top.slice(start, end + 1), ...bottom.slice(start, end + 1).reverse()]
    c.beginPath()
    for (const q of section) c.lineTo(q.x, q.y)
    c.closePath()
    c.fillStyle = colors[(j + 1) % colors.length]
    c.fill()
    if (j < count) path(c, [top[end], bottom[end]], 1.55, '#283a51')
    if (j % 2 || j === count) {
      const i = Math.round((start + end) / 2)
      const pos = between(top[i], bottom[i], j % 3 ? 0.62 : 0.35)
      c.save()
      c.translate(pos.x, pos.y)
      c.rotate(Math.atan2(top[i].x - bottom[i].x, bottom[i].y - top[i].y))
      for (let k = -1; k <= 1; k++) line(c, [k * 3.5 - 2, 3, k * 3.5 + 2, -3], 1, '#35496367')
      c.restore()
    }
    start = end
  }
  path(
    c,
    top.map((q, i) => between(q, bottom[i], 0.1)),
    1.45,
    '#ffffff90',
  )
  path(
    c,
    bottom.map((q, i) => between(q, top[i], 0.11)),
    2,
    '#31456217',
  )
  path(c, closed, 1.9)
  c.restore()
}

function stones(c: Pen, level: Level, margin: number) {
  const rnd = random(571)
  for (const block of level.platforms) {
    const wall = block.wall
    c.save()
    if (block.angle) {
      const pivot = center(block)
      c.translate(pivot.x, pivot.y)
      c.rotate(block.angle)
      c.translate(-pivot.x, -pivot.y)
    }
    for (const [i, row] of courses(block).entries()) {
      const { y, height: h } = row
      const left = wall === 'left' ? -margin : row.x
      const right = wall === 'right' ? WIDTH + margin : row.x + row.width
      const cap = wall && i === 0
      c.fillStyle = '#17253a14'
      c.fillRect(left, y + 3, right - left, h + 1)
      const seams = [left]
      if (!cap) {
        const stride = wall ? 92 : row.width / (block.ledge ? Math.round(row.width / 46) : 3)
        const first =
          wall === 'left' ? (i % 2 === 0 ? 48 : 92) : wall === 'right' ? (i % 2 === 0 ? 66 : 92) : stride
        for (let x = row.x + first; x < right - 24; x += stride) seams.push(x)
        if (wall === 'left')
          for (let x = first - stride; x > left + 20; x -= stride) seams.splice(1, 0, x)
      }
      seams.push(right)
      for (let j = 1; j < seams.length; j++) {
        const x = seams[j - 1],
          w = seams[j] - x
        c.fillStyle = cap ? '#dce2e9' : colors[(i * 2 + j + Math.floor(rnd() * 3)) % colors.length]
        c.fillRect(x, y, w, h)
        c.fillStyle = '#ffffff50'
        c.fillRect(x, y + 1, w, cap ? 3 : 1.3)
        c.fillStyle = '#42566b0d'
        c.fillRect(x, y + h - 3, w, 2.6)
        if (rnd() > 0.45 || !wall || cap) {
          const top = cap || rnd() < 0.5
          const xx = rnd() < 0.5 ? x + 5 : x + w - 14,
            yy = top ? y + 5 : y + h - 10
          for (let k = 0; k < 3; k++)
            line(c, [xx + k * 3.6, yy + 6.5, xx + k * 3.6 + 3.7, yy], 1.1, '#35496357')
        }
        oval(c, x + w * (0.1 + rnd() * 0.75), y + h * (0.25 + rnd() * 0.5), 1.1, 1, '#35496327')
        if (j > 1) line(c, [x, y, x + rnd() * 0.65 - 0.32, y + h], 1.8, '#2e3f55')
      }
      c.strokeStyle = wall ? '#354457' : ink
      c.lineWidth = wall ? 1.65 : 1.9
      c.strokeRect(left, y, right - left, h)
    }
    c.restore()
  }
}
function flag(c: Pen, goal: Portal, floating: boolean) {
  c.save()
  c.translate(goal.x + (floating ? 40 : 42), goal.y + (floating ? goal.ry : 68))
  line(c, [0, 0, 10, -76], 2.6)
  oval(c, 10, -76, 3.2, 3.2, paper, 2.5)
  c.translate(9, -70)
  if (floating) c.scale(0.92, 1)
  c.rotate(0.13)
  const wave = (col: number, row: number) => 5 * Math.sin(col * 1.3 + 1.1) * 0.25 + row * 9.5
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      c.fillStyle = (i + j) % 2 ? paper : ink
      c.beginPath()
      c.moveTo(10 * i, wave(i, j))
      c.lineTo(10 * (i + 1), wave(i + 1, j))
      c.lineTo(10 * (i + 1), wave(i + 1, j + 1))
      c.lineTo(10 * i, wave(i, j + 1))
      c.closePath()
      c.fill()
      c.strokeStyle = c.fillStyle
      c.lineWidth = 0.65
      c.stroke()
    }
  line(
    c,
    [
      0,
      wave(0, 0),
      10,
      wave(1, 0),
      20,
      wave(2, 0),
      30,
      wave(3, 0),
      40,
      wave(4, 0),
      40,
      wave(4, 3),
      30,
      wave(3, 3),
      20,
      wave(2, 3),
      10,
      wave(1, 3),
      0,
      wave(0, 3),
    ],
    1.55,
  )
  c.restore()
}
export function landscape(
  c: Pen,
  level: Level,
  margin: number,
  vertical: number,
  image?: HTMLImageElement,
) {
  c.fillStyle = paper
  c.fillRect(-margin, -vertical, WIDTH + 2 * margin, HEIGHT + 2 * vertical)
  if (image) scenery(c, image, margin, vertical)
  if (level.environment !== 'moonlit') {
    for (const [x, y, s] of [
      [1044, 82, 1],
      [1003, 106, 0.82],
      [1084, 103, 0.7],
    ]) {
      c.save()
      c.translate(x, y)
      c.scale(s, s)
      shape(c, 'M-12 1 Q-4 -3 0 6 Q4 -3 12 1', '', 1.8, ink)
      c.restore()
    }
  }
  stones(c, level, margin)
  for (const mesh of level.meshes) curvedStone(c, mesh)
  flag(
    c,
    level.goal,
    level.platforms.some((b) => b.ledge === 'right'),
  )
}
