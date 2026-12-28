import challenges from './challenges.json'
import { HEIGHT, WIDTH, tuning } from '../core/config'
import type { Point } from '../core/math'
import { topEdge, sampleBrick, type BrickMesh, type CurvedBrick } from './stone'

export const environments = ['alpine', 'rooftops', 'pine', 'desert', 'moonlit'] as const
export type Environment = (typeof environments)[number]
export type Template = 'T01' | 'T02' | 'T03' | 'T04' | 'T05' | 'T06' | 'T07' | 'T08' | 'T09' | 'T10'

export type Platform = Point & {
  id: string
  width: number
  height: number
  angle: number // clockwise radians about the rectangle center
  optional: boolean
  wall?: 'left' | 'right'
  ledge?: 'left' | 'right'
}
export type Portal = Point & { rx: number; ry: number }
type Dialogue = Record<'intro' | 'fail' | 'win', string[]>
export interface LevelData {
  id: string
  number: number
  // Unmarked legacy layouts are protected too. Only generated slots may be regenerated.
  origin?: { kind: 'custom' } | { kind: 'generated'; seed: number; revision: number }
  template: Template
  category?: string
  difficulty: 1 | 2 | 3 | 4 | 5
  environment: Environment
  platforms: Platform[]
  curves?: CurvedBrick[]
  // Legacy walls specify anchors. Floating ledges derive them on load.
  start?: Portal
  goal?: Portal
  spawn?: Point
  dialogue?: Partial<Dialogue>
  // Evaluate objectives during a ride. They never gate the Ride action.
  objectives?: {
    requiredBricks?: string[]
    checkpoints?: (Portal & { id: string; base: string; connection?: 'entry' | 'exit' | 'both' | 'either' })[]
    ordered?: boolean
    jumpTargets?: string[]
  }
  coin?: Point
  inkLimit?: number
  rewards?: { coins?: number; inkRefill?: number; firstClear?: number }
}
export type Level = LevelData & {
  spawn: Point
  start: Portal
  goal: Portal
  meshes: BrickMesh[]
  markers: Point[]
  dialogue: Dialogue
  templatePreview?: true
}

export function canRegenerate(existing: LevelData, replacement: LevelData) {
  return (
    existing.origin?.kind === 'generated' &&
    replacement.origin?.kind === 'generated' &&
    existing.id === replacement.id &&
    existing.number === replacement.number
  )
}

const inside = (q?: Point) =>
  !!q &&
  Number.isFinite(q.x) &&
  Number.isFinite(q.y) &&
  q.x >= 0 &&
  q.y >= 0 &&
  q.x <= WIDTH &&
  q.y <= HEIGHT
const positive = (v: number) => Number.isFinite(v) && v > 0
const validId = (v: unknown) => typeof v === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(v)
const record = (v: unknown) => v && typeof v === 'object' && !Array.isArray(v)

// Validate only authored configuration, never the player's ink or its solvability.
export function loadLevel(raw: unknown): Level {
  const original = raw as LevelData
  // Stable-ID extras leave the authored geometry and late-game limits intact.
  const extras: Record<string, {coin: Point; inkLimit?: number}> = challenges
  const data = { ...extras[original?.id], ...original }
  function check(ok: unknown, message: string): asserts ok {
    if (!ok) throw new Error('Level ' + (data?.id ?? '?') + ' - ' + message)
  }
  check(validId(data?.id), 'missing or invalid ID')
  const source = data.origin
  if (source !== undefined) {
    check(
      source?.kind === 'custom' ||
        (source?.kind === 'generated' &&
          Number.isSafeInteger(source.seed) &&
          Number.isSafeInteger(source.revision) &&
          source.revision > 0),
      'invalid level origin',
    )
  }
  const { number, platforms, objectives, difficulty } = data
  check(Number.isInteger(number) && number >= 1 && number <= 100, 'invalid display number')
  check(typeof data.template === 'string' && /^T(0[1-9]|10)$/.test(data.template), 'unknown template')
  check(Number.isInteger(difficulty) && difficulty >= 1 && difficulty <= 5, 'invalid difficulty')
  check(environments[Math.floor((number - 1) / 20)] === data.environment, 'invalid environment')
  const ids = new Set(['start', 'goal', 'spawn'])
  function register(id: string) {
    check(validId(id) && !ids.has(id), 'duplicate or invalid object ID ' + id)
    ids.add(id)
  }
  function portal(q: Portal | undefined, name: string): asserts q is Portal {
    check(
      q &&
        inside(q) &&
        positive(q.rx) &&
        positive(q.ry) &&
        q.x >= q.rx &&
        q.x + q.rx <= WIDTH &&
        q.y >= q.ry &&
        q.y + q.ry <= HEIGHT,
      'invalid ' + name + ' portal',
    )
  }
  check(Array.isArray(platforms), 'missing platforms')
  const rectangles = new Set<string>()
  for (const block of platforms) {
    register(block?.id)
    const { x, y, width, height, wall, ledge, angle, optional } = block
    check(
      inside(block) &&
        positive(width) &&
        positive(height) &&
        width <= WIDTH &&
        height <= HEIGHT &&
        Number.isFinite(angle) &&
        typeof optional === 'boolean',
      'invalid rectangle ' + block.id,
    )
    if (wall !== undefined || ledge !== undefined) {
      const side = ledge ?? wall
      check(
        !(wall && ledge) &&
          (side === 'left' ? x === 0 : side === 'right' && x + width === WIDTH) &&
          angle === 0 &&
          !optional &&
          width > 62,
        'invalid edge platform ' + block.id,
      )
    } else {
      check(topEdge(block).every(inside), 'top edge outside world ' + block.id)
      check(number > 10 || optional, 'introductory bricks must be optional')
    }
    const key = [x, y, width, height, angle].join('/')
    check(!rectangles.has(key), 'duplicate rectangle ' + block.id)
    rectangles.add(key)
  }
  const starts = platforms.filter((b) => (b.ledge ?? b.wall) === 'left')
  const ends = platforms.filter((b) => (b.ledge ?? b.wall) === 'right')
  check(
    starts.length === 1 && ends.length === 1 && starts[0].width < ends[0].x,
    'expected one start and one destination platform',
  )
  const margin = tuning.base / 2 + tuning.radius
  const left = starts[0],
    right = ends[0]
  const floating = !!left.ledge
  check(floating === !!right.ledge, 'mixed ledges and walls')
  const spawn = floating
    ? { x: left.x + left.width - margin - 10, y: left.y - tuning.radius }
    : data.spawn
  const start = floating ? { x: left.x + 51, y: left.y - 60, rx: 26, ry: 60 } : data.start
  const goal = floating ? { x: right.x + 43, y: right.y - 60, rx: 26, ry: 60 } : data.goal
  portal(start, 'start')
  portal(goal, 'goal')
  check(spawn, 'missing bicycle spawn')
  if (floating)
    check(
      start.x + start.rx <= spawn.x - margin &&
        right.width >= 134 &&
        left.y + left.height <= HEIGHT &&
        right.y + right.height <= HEIGHT,
      'insufficient ledge clearance',
    )
  check(
    inside(spawn) &&
      spawn.x >= margin &&
      spawn.x + margin <= starts[0].width &&
      spawn.y + tuning.radius === starts[0].y &&
      spawn.y >= 77 &&
      start.x < spawn.x,
    'invalid bicycle spawn on starting platform',
  )
  check(start.x < starts[0].width && goal.x >= ends[0].x, 'portal outside its platform')

  check(data.curves === undefined || Array.isArray(data.curves), 'invalid curves')
  const meshes = (data.curves ?? []).map((curve) => {
    register(curve?.id)
    const { start: a, control: b, end: c, thickness, optional } = curve
    check(
      inside(a) &&
        inside(b) &&
        inside(c) &&
        a.x < b.x &&
        b.x < c.x &&
        positive(thickness) &&
        thickness >= 1 &&
        typeof optional === 'boolean' &&
        (number > 10 || optional),
      'invalid curved brick ' + curve.id,
    )
    const mesh = sampleBrick(curve)
    check(mesh.bottom.every(inside), 'curve outside world ' + curve.id)
    const key = [a.x, a.y, b.x, b.y, c.x, c.y].join('/')
    check(!rectangles.has(key), 'duplicate curve ' + curve.id)
    rectangles.add(key)
    return mesh
  })

  if (objectives !== undefined) {
    check(record(objectives), 'invalid objectives')
    check(objectives.ordered === undefined || typeof objectives.ordered === 'boolean', 'invalid order')
    for (const refs of [objectives.requiredBricks, objectives.jumpTargets]) {
      if (refs === undefined) continue
      check(
        Array.isArray(refs) &&
          new Set(refs).size === refs.length &&
          refs.every((id) => platforms.some((b) => b.id === id) || meshes.some((m) => m.id === id)),
        'unknown platform reference',
      )
    }
    check(number > 10 || (!objectives.requiredBricks?.length && !objectives.jumpTargets?.length), 'required introductory bricks')
    check(
      objectives.checkpoints === undefined || Array.isArray(objectives.checkpoints),
      'invalid checkpoints',
    )
    for (const gate of objectives.checkpoints ?? []) {
      register(gate?.id)
      portal(gate, gate.id)
      check(gate.connection===undefined || ['entry','exit','both','either'].includes(gate.connection),'invalid connection rule')
      const pad = platforms.find((b) => b.id === gate.base)
      check(pad && !pad.angle && gate.x >= pad.x && gate.x <= pad.x + pad.width &&
        Math.abs(gate.y + gate.ry - pad.y) < 0.01, 'checkpoint must sit on its base')
    }
  }
  check(data.coin === undefined || inside(data.coin), 'invalid coin position')
  check(data.inkLimit === undefined || (number > 10 && positive(data.inkLimit)), 'invalid ink limit')
  if (data.rewards !== undefined)
    check(
      record(data.rewards) && Object.values(data.rewards).every((n) => Number.isFinite(n) && n >= 0),
      'invalid rewards',
    )
  const lines = data.dialogue
  check(lines === undefined || record(lines), 'invalid dialogue')
  for (const pool of Object.values(lines ?? {}))
    check(
      Array.isArray(pool) && pool.length && pool.every((s) => typeof s === 'string' && s.trim()),
      'invalid dialogue line',
    )
  const dialogue = { intro: [''], fail: ['I meant to do that.'], win: ['We did it!'], ...lines }
  const markers = platforms.flatMap((block) => {
    const [left, right] = topEdge(block)
    const side = block.ledge ?? block.wall
    return side === 'left' ? [right] : side === 'right' ? [left] : [left, right]
  })
  for (const { top } of meshes) markers.push(top[0], top.at(-1)!)
  if (meshes.length) markers.sort((a, b) => a.x - b.x)
  return { ...data, spawn, start, goal, meshes, markers, dialogue }
}
