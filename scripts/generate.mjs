import { existsSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { withEngine, read, file, folder, pad } from './verify-rides.mjs'
import designs from './designs.mjs'

const publish = process.argv.includes('--save')
const verifyOnly = process.argv.includes('--verify')
const replace = process.argv.filter((a) => /^\d+$/.test(a)).map(Number)
assert.ok(!verifyOnly || (!publish && !replace.length), 'Verification never replaces configurations')
const counts = {},
  ratings = {}
const results = []
await withEngine(({ verifyTemplates, verify, canRegenerate, loadLevel }) => {
  verifyTemplates()
  const ids = new Set()
  for (const [index, design] of designs.entries()) {
    const n = index + 1
    const path = file(n)
    let { data, plan } = design
    const old = existsSync(path) ? read(path) : null
    if (old) {
      if (replace.includes(n)) {
        assert.ok(canRegenerate(old, data), 'Protected slot ' + n)
      } else {
        data = old
        if (existsSync(folder + '/' + data.id + '.json')) plan = undefined
        else assert.ok(canRegenerate(old, design.data), 'Supply a private route for protected slot ' + n)
      }
    } else assert.ok(!verifyOnly, 'Missing ' + path)
    const level = loadLevel(data)
    if (plan && (!old || replace.includes(n))) {
      const { spawn, start, goal } = level
      Object.assign(data, { spawn, start, goal })
    }
    assert.ok(!ids.has(data.id) && data.number === n, 'Duplicate identity or slot ' + n)
    assert.ok(n > 10 || !data.objectives?.checkpoints?.length)
    ids.add(data.id)
    const result = verify(data, plan)
    results.push({ data, result, write: !old || replace.includes(n) })
    counts[data.template] = (counts[data.template] ?? 0) + 1
    ratings[data.difficulty] = (ratings[data.difficulty] ?? 0) + 1
  }
})
// Compare topology as well as position. Check for both near copies and
// reused riding patterns, including different layouts with the same line.
function compare(records) {
  const seen = new Set()
  const profiles = []
  const close = (a, b, delta) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) <= delta)
  for (const { data, result } of records) {
    const { platforms, curves = [], objectives = {}, number: n } = data
    const key = JSON.stringify([platforms, curves])
    assert.ok(!seen.has(key), 'Duplicate layout ' + n)
    seen.add(key)
    const points = [
      ...platforms.flatMap((r) => [r.x, r.y, r.width, r.height, Math.round(130 * r.angle)]),
      ...curves.flatMap((c) => [c.start.x, c.start.y, c.control.x, c.control.y, c.end.x, c.end.y]),
    ]
    const trace = result.trace.map((y) => y - result.trace[0])
    const rule = [
      objectives.checkpoints?.length ?? 0,
      objectives.requiredBricks?.length ?? 0,
      objectives.jumpTargets?.length ?? 0,
      !!data.inkLimit,
    ].join('/')
    for (const other of profiles) {
      assert.ok(!close(points, other.points, 26), 'Near-identical layouts ' + other.n + ' and ' + n)
      if (rule === other.rule && close(trace, other.trace, 21))
        throw Error('Repeated route pattern ' + other.n + ' and ' + n)
      if (n === other.n + 1)
        assert.notEqual(data.template, other.template, 'Consecutive template at ' + n)
    }
    profiles.push({ n, rule, trace, points, template: data.template })
  }
}
const failed = results.filter((r) => !r.result.verified)
console.log(
  'Verified',
  results.length - failed.length,
  'of',
  results.length,
  'including',
  results.filter((r) => r.result.cached).length,
  'cached. Failed:',
  failed.map((r) => r.data.number),
)
if (failed.length) process.exitCode = 1
else {
  compare(results)
  assert.equal(results.length, 100)
  console.log(counts, ratings)
  if (publish)
    for (const { data, write } of results)
      if (write) writeFileSync(file(data.number), JSON.stringify(data, null, 2) + '\n')
  const meta = results.map(({ data, result: r }) => ({
    number: pad(data.number),
    id: data.id,
    verified: r.verified,
    digest: r.digest,
    seconds: r.seconds,
    ink: r.length,
  }))
  if (publish || verifyOnly)
    writeFileSync('scripts/campaign-verification.json', JSON.stringify(meta, null, 2) + '\n')
}
