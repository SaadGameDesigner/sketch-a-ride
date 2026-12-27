import { ink, paper, WIDTH } from '../core/config'
import { courses } from '../levels/stone'
import type { Level, Portal } from '../levels/one'
import { line, oval, shape, random, type Pen } from './pen'

function mountains(c: Pen) {
  const wash = 'rgba(133,175,182,.09)',
    edge = 'rgba(111,158,170,.26)'
  shape(c, 'M130 746 L271 612 L319 639 L349 649 L394 637 L448 677 L510 740Z', wash, 1.6, edge)
  shape(c, 'M143 731 L269 640 L321 669 L393 696 L473 730Z', wash)
  shape(c, 'M271 612 l-8 17 14 10 M271 612 l16 18', '', 1.1, edge)
  shape(
    c,
    'M754 746 L809 663 L846 627 L889 646 L937 628 L990 598 L1039 621 L1130 656 L1220 748Z',
    wash,
    1.6,
    edge,
  )
  shape(c, 'M849 737 L944 660 L1021 636 L1142 670 L1154 742Z', wash)
  shape(c, 'M990 598 l-11 22 15 10 M990 598 l14 21', '', 1.1, edge)
  const rand = random(94)
  for (const side of [0, 1]) {
    for (let i = 0; i < 24; i++) {
      const x = side ? 906 + rand() * 183 : 190 + rand() * 233
      const y = side
        ? 690 + Math.sin(x / 24) * 10 + rand() * 9
        : 690 + Math.cos(x / 27) * 9 + rand() * 10
      const h = 7 + rand() * 16
      c.save()
      c.translate(x, y)
      c.scale(h / 20, h / 20)
      c.globalAlpha = 0.08 + rand() * 0.09
      shape(c, 'M0 -20 L-3 -12 H-1.7 L-5 -6 H-2.8 L-6 0 H6 L2.8 -6 H5 L1.7 -12 H3Z', '#508c92')
      line(c, [0, -5, 0, 4], 1.8, '#508c92')
      c.restore()
    }
  }
  for (const [x, y, s] of [
    [1111, 96, 1],
    [1073, 112, 0.82],
    [1151, 123, 0.69],
  ]) {
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    shape(c, 'M-12 1 Q-4 -3 0 6 Q4 -3 12 1', '', 1.8, ink)
    c.restore()
  }
}
function stones(c: Pen, level: Level, margin: number) {
  const rnd = random(571)
  const colors = ['#cdd6e0', '#dbe1e9', '#d5dce5', '#cbd4df', '#dce2e9', '#d6dde5']
  for (const block of level.platforms) {
    const wall = block.wall
    for (const [i, row] of courses(block).entries()) {
      const { y, height: h } = row
      const left = wall === 'left' ? -margin : row.x
      const right = wall === 'right' ? WIDTH + margin : row.x + row.width
      const cap = wall && i === 0
      c.fillStyle = '#17253a14'
      c.fillRect(left, y + 3, right - left, h + 1)
      const seams = [left]
      if (!cap) {
        const stride = wall ? 92 : row.width / 3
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
  }
}
function flag(c: Pen, goal: Portal) {
  c.save()
  c.translate(goal.x + 42, goal.y + 68)
  line(c, [0, 0, 10, -76], 2.6)
  oval(c, 10, -76, 3.2, 3.2, paper, 2.5)
  c.translate(9, -70)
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
export function landscape(c: Pen, level: Level, margin: number, vertical: number) {
  const rand = random(776)
  c.fillStyle = paper
  c.fillRect(-margin, -vertical, 1280 + 2 * margin, 720 + 2 * vertical)
  for (let y = -Math.ceil(vertical / 24) * 24; y < 720 + vertical; y += 24) {
    for (let x = -Math.ceil(margin / 24) * 24; x < 1280 + margin; x += 24) {
      oval(c, x + 4, y + 4, 0.86, 0.86, 'rgba(91,112,132,' + (0.035 + rand() * 0.052) + ')')
      for (let i = 0; i < 15; i++) {
        c.fillStyle = rand() < 0.5 ? '#b9906809' : '#ffffff40'
        c.fillRect(x + rand() * 24, y + rand() * 24, rand() * 1.35, 0.7)
      }
    }
  }
  mountains(c)
  stones(c, level, margin)
  flag(c, level.goal)
}
