// Offline authoring and proof. Only the point and new base allowance ship.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { withEngine, read, file, folder } from './verify-rides.mjs'

const out = 'qa-local/phase-4/proofs'
mkdirSync(out, { recursive: true })
const sidecar = 'src/levels/challenges.json'
const extras = read(sidecar)
const limited = new Set([
  11, 17, 22, 25, 28, 33, 36, 39, 43, 45, 48, 50, 53, 56, 58, 60, 62, 64, 66, 68, 70, 72, 74, 76, 78, 80,
])
const sha = (data) => createHash('sha256').update(JSON.stringify(data)).digest('hex')
const version = sha(
  [
    'package-lock.json',
    ...[
      'core/config',
      'core/game',
      'core/math',
      'drawing/roads',
      'character/pose',
      'levels/stone',
      'levels/level',
      'physics/ride',
      'physics/units',
      'physics/tumble',
      'physics/objectives',
      'physics/pickup',
    ].map((s) => 'src/' + s + '.ts'),
  ].map((s) => readFileSync(s, 'utf8').replaceAll('\r', '')),
)
const round = (n) => +n.toFixed(2)
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const restrictions = process.argv.slice(2).map(Number)

// Prefer a shaped approach to an existing ramp, or a low dive or arch in open space.
function* approaches(input, n) {
  // On short, steep entries try a crest before the descent or an extended jump lip.
  if (n === 97) {
    const [a, b] = input[0]
    for (const dy of [-44, -31, -21, 25, 14, -13, 10, -8])
      for (const t of [0.55, 0.72, 0.38]) {
        yield [
          [a, { x: Math.round(a.x + (b.x - a.x) * t), y: Math.round(a.y + (b.y - a.y) * t + dy) }, b],
          ...input.slice(1),
        ]
      }
    for (const dx of [52, 36, 23])
      for (const dy of [-23, -16, -11, -7, 0, 8]) {
        yield [
          input[0],
          [
            { x: 658, y: 391 },
            { x: 658 + dx, y: 391 + dy },
          ],
          ...input.slice(1),
        ]
      }
    return
  }
  const bySize = input
    .map((s, i) => ({ i, width: s.at(-1).x - s[0].x }))
    .sort((a, b) => b.width - a.width)
  const sign = [-1, 1, -1, -1, 1, -1, 1][(n - 1) % 7]
  for (const factor of [1, -1, 0.65, -0.65, 0.4, -0.4, 1.25, -1.25, 0.25, -0.25, 0.16, -0.16]) {
    for (const { i, width } of bySize) {
      if (width < 43) continue
      const s = input[i]
      const height = Math.min(112, width * (n <= 10 ? 0.235 : 0.27)) * factor * sign
      const center = n === 11 ? 0.65 : [0.4, 0.6, 0.5, 0.56, 0.44][(n + i) % 5]
      const shape = [s[0]]
      for (let j = 1; j < s.length; j++) {
        const a = s[j - 1],
          b = s[j]
        const count = Math.max(3, Math.ceil(dist(a, b) / 28))
        for (let k = 1; k <= count; k++) {
          if (k === count && j === s.length - 1) {
            shape.push(b)
            continue
          }
          const t = k / count,
            x = a.x + (b.x - a.x) * t,
            f = (x - s[0].x) / width
          const u = f < center ? f / center : (1 - f) / (1 - center)
          shape.push({
            x: round(x),
            y: round(a.y + (b.y - a.y) * t + height * Math.sin((u * Math.PI) / 2) ** 2),
          })
        }
      }
      if (shape.some((p) => p.y < 132 || p.y > 628)) continue
      yield input.map((r, k) => (i === k ? shape : r))
    }
  }
}

await withEngine(({ loadLevel, Game, inkUsed, tuning, mounted, pickupRadii, segmentDistance }) => {
  function ride(level, input, record = false) {
    const g = new Game(level, { play() {} })
    for (const s of input) {
      g.begin(s[0], true, tuning.snap)
      for (const p of s.slice(1, -1)) g.book.move(p)
      g.book.finish(s.at(-1))
    }
    const ink = inkUsed(g.book.roads)
    if (ink > (level.inkLimit ?? Infinity) - 0.001) return
    g.start()
    const r = g.ride,
      path = []
    while (r.status === 'riding') {
      g.step()
      if (record && r.status === 'riding') path.push(mounted(r.sample(1), r.posture))
    }
    const valid = r.status === 'victory' && !r.objectives.missing && !r.safeFlip
    const result = {
      input,
      ink: round(ink),
      ticks: Math.round(r.elapsed / tuning.step),
      collected: r.pickedAt !== undefined,
    }
    r.dispose()
    if (valid) return { path, ink, result }
  }
  function choose(l, normal, detour, minimum) {
    const blocks = [
      ...l.meshes.map((m) => m.outline),
      ...l.platforms.map((b) => {
        const u = Math.cos(b.angle),
          v = Math.sin(b.angle)
        return [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([x, y]) => ({
          x: b.x + b.width / 2 + (x * b.width * u - y * b.height * v) / 2,
          y: b.y + b.height / 2 + (x * b.width * v + y * b.height * u) / 2,
        }))
      }),
    ]
    const open = (p) => {
      if (p.x < (l.number === 97 ? 260 : 287) || p.x > 1075 || p.y < 105 || p.y > 611) return false
      if (l.objectives?.checkpoints?.some((g) => Math.abs(g.x - p.x) < 62 && Math.abs(g.y - p.y) < 105))
        return false
      if (l.number <= 30) {
        const f = (p.x - l.spawn.x) / (l.goal.x - l.spawn.x)
        const ground = (l.spawn.y + tuning.radius) * (1 - f) + (l.goal.y + l.goal.ry) * f
        if (p.y > ground - 120 && p.y < ground + 20) return false
      }
      for (const poly of blocks) {
        let inside = false
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i],
            b = poly[(i + 1) % poly.length]
          if (segmentDistance(p, a, b) < 31) return false
          if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x)
            inside = !inside
        }
        if (inside) return false
      }
      return true
    }
    let best
    const target = l.number === 11 ? 537 : 400 + ((l.number * 273) % 533)
    for (let t = 0; t < detour.length; t += 4) {
      const positions = detour[t]
      for (const [i, dy] of [
        [0, -10],
        [0, -19],
        [0, -24],
        [5, 18],
        [4, 25],
        [5, 31],
      ]) {
        const p = { x: Math.round(positions[i].x), y: Math.round(positions[i].y + dy) }
        if (!open(p)) continue
        let gap = Infinity
        for (let k = 0; k < normal.length; k += 2) {
          const frame = normal[k]
          if (Math.abs(frame[3].x - p.x) > 142) continue
          for (let j = 0; j < frame.length; j++) {
            const q = frame[j]
            const d = Math.sqrt((q.x - p.x) ** 2 + (q.y - p.y) ** 2) - pickupRadii[j]
            if (d < gap) gap = d
          }
          if (gap < minimum) break
        }
        if (gap < minimum) continue
        const depth = pickupRadii[i] - Math.abs(dy)
        const score = Math.min(73, gap) * 0.98 + depth * 0.78 - Math.abs(p.x - target) * 0.049
        if (!best || score > best.score)
          best = { coin: p, score, clearance: round(gap), depth: round(depth) }
      }
    }
    return best
  }
  const failed = []
  let pass = 0,
    cached = 0,
    attempts = 0
  for (let n = 1; n <= 100; n++) {
    if (restrictions.length && !restrictions.includes(n)) continue
    const raw = read(file(n)),
      id = raw.id,
      input = read(folder + '/' + id + '.json').input
    const path = out + '/' + id + '.json'
    const digest = () => sha([version, raw, input, extras[id]])
    if (existsSync(path) && read(path).digest === digest()) {
      pass++
      cached++
      continue
    }
    const l = loadLevel({ ...raw, inkLimit: raw.inkLimit, coin: undefined })
    const normal = ride(l, input, true)
    assert.ok(normal, 'Base route ' + n)
    let choice, alternate
    for (const proposal of approaches(input, n)) {
      attempts++
      const d = ride(l, proposal, true)
      if (!d) continue
      const q = choose(l, normal.path, d.path, 5)
      if (q && (!choice || q.score > choice.score)) {
        choice = q
        alternate = d
      }
      if (
        choice &&
        choice.clearance >= Math.min(28, 7 + Math.max(...input.map((s) => s.at(-1).x - s[0].x)) * 0.045)
      )
        break
    }
    if (!choice) {
      failed.push(n)
      console.log('No candidate', n)
      continue
    }
    const extra = { coin: choice.coin }
    if (limited.has(n)) {
      const headroom = n <= 20 ? 1.25 : n <= 40 ? 1.2 : n <= 60 ? 1.17 : 1.13
      extra.inkLimit = Math.ceil((Math.max(normal.ink, alternate.ink) * headroom) / 5) * 5
    }
    const actual = loadLevel({ ...raw, ...extra })
    const a = ride(actual, input)?.result,
      b = ride(actual, alternate.result.input)?.result
    if (!a || !b || a.collected || !b.collected) {
      failed.push(n)
      console.log('Check', n)
      continue
    }
    extras[id] = extra
    writeFileSync(
      path,
      JSON.stringify({
        digest: digest(),
        id,
        n,
        base: actual.inkLimit ?? null,
        ...choice,
        ordinary: a,
        detour: b,
      }) + '\n',
    )
    pass++
    if (n % 10 === 0) console.log('Through', n, 'verified', pass, 'candidates', attempts)
  }
  const ordered = {}
  for (let n = 1; n <= 100; n++) {
    const id = read(file(n)).id
    if (extras[id]) ordered[id] = extras[id]
  }
  writeFileSync(sidecar, JSON.stringify(ordered, null, 2) + '\n')
  console.log({ pass, cached, failed, attempts, total: Object.keys(ordered).length })
  if (failed.length) process.exitCode = 1
})
