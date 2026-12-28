import type { Game } from '../core/game'
import { ink, paper, HEIGHT, WIDTH, tuning, red } from '../core/config'
import { clamp, distance, point as p, type Point } from '../core/math'
import { type Look, original } from '../core/economy'
import { paintCoin } from './coin'
import { goldenSketch } from './gold'
import { topEdge } from '../levels/stone'
import { pose } from '../character/pose'
import { cyclist } from './cyclist'
import { bubbleSlot, impactArt, stuntAccent } from './comic'
import { landscape, loadEnvironment } from './landscape'
import { clipEntrance, paintPortal, portalFrame } from './portals'
import { line, oval, path, type Pen } from './pen'

type Caption = NonNullable<ReturnType<typeof bubbleSlot>> & { width: number }
function bubble(c: Pen, text: string, slot: Caption) {
  c.save()
  c.font = '700 21px Caveat'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const { left, tip, y, width: w } = slot
  c.beginPath()
  c.moveTo(tip + 7, y - 12)
  c.lineTo(tip - 2, y)
  c.lineTo(tip - 7, y - 12)
  c.arcTo(left, y - 12, left, y - 52, 16)
  c.arcTo(left, y - 52, left + w, y - 52, 16)
  c.arcTo(left + w, y - 52, left + w, y - 12, 16)
  c.arcTo(left + w, y - 12, tip + 7, y - 12, 16)
  c.closePath()
  c.fillStyle = '#fffcf6'
  c.fill()
  c.lineWidth = 1.7
  c.strokeStyle = ink
  c.stroke()
  c.fillStyle = ink
  c.fillText(text, left + w / 2, y - 31)
  c.restore()
}

function feedback(c: Pen, g: Game) {
  const ride = g.ride!
  if (ride.reason || ride.stunt) {
    const stunt = ride.stunt
    const age = stunt ? ride.elapsed - stunt.at : ride.crashTime
    const text = stunt?.text ?? ride.reason!
    const k = Math.min(1, age * 7)
    const center = stunt ? ride.frame : ride.impactPoint
    if (ride.contactPoint && age < 0.26) {
      const { x, y } = ride.contactPoint
      c.save()
      c.globalAlpha = Math.min(1, (0.26 - age) * 8)
      for (let i = 0; i < 7; i++) {
        const a = i * 0.898 + 0.3
        const start = 4 + 11 * k,
          end = start + 6 + (i % 3) * 2
        const dx = Math.cos(a),
          dy = Math.sin(a)
        line(
          c,
          [x + dx * start, y + dy * start, x + dx * end, y + dy * end],
          2.2,
          i % 2 ? red : '#ed991e',
        )
      }
      c.restore()
    }
    c.save()
    if (stunt) c.globalAlpha = clamp((0.72 - age) * 6, 0, 1)
    c.translate(clamp(center.x, 134, 1146), clamp(center.y - (stunt ? 106 + k * 12 : 52), 110, 560))
    c.rotate(-0.12)
    c.scale(0.78 + 0.22 * k, 0.78 + 0.22 * k)
    c.font = stunt ? 'italic 700 31px "Barlow Condensed"' : 'italic 700 42px "Barlow Condensed"'
    c.textAlign = 'center'
    const r = c.measureText(text).width / 2
    c.lineWidth = 8
    c.strokeStyle = paper
    c.strokeText(text, 0, 0)
    c.fillStyle = ink
    c.fillText(text, 0, 0)
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const x = (r + 7) * s,
          y = -24 + i * 8
        line(c, [x, y, x + s * (10 + k * 5), y + (i - 1) * 8], 2.7, red)
      }
    c.restore()
  }
  const dt = g.time - g.landedAt
  if (dt < 0.3 && ride.touchdown && ride.status === 'riding') {
    c.save()
    c.globalAlpha = 1 - dt / 0.3
    const { point, normal, speed } = ride.touchdown
    c.translate(point.x, point.y)
    c.rotate(Math.atan2(normal.x, -normal.y))
    const d = dt * Math.min(140, speed * 0.4)
    for (const side of [-1, 1]) {
      line(c, [side * (6 + d), -2, side * (13 + d), -6 - d * 0.45], 1.9, '#65758a')
      line(c, [side * (2 + d * 0.65), -5, side * (5 + d * 0.65), -10 - d * 0.6], 1.5, '#65758a')
      oval(c, side * (17 + d), -3 - d * 0.27, 1.65, 1.65, '#94a6b2')
    }
    c.restore()
  }
  if (ride.status === 'victory') {
    const t = g.time - g.wonAt
    if (t > 1.6) return
    c.save()
    c.globalAlpha = clamp((1.6 - t) * 2, 0, 1)
    for (let i = 0; i < 19; i++) {
      const a = i * 2.4,
        spread = 0.4 + ((i * 7) % 17) / 18
      c.save()
      c.translate(
        g.level.goal.x + Math.sin(a) * (21 + t * 137) * spread,
        g.level.goal.y - 36 - (60 + Math.cos(a) * 106) * t * spread + 112 * t * t,
      )
      c.rotate(a + t * 5)
      c.fillStyle = ['#28b5c6', red, '#ffb231', ink][i % 4]
      c.fillRect(-2, -3, 4, 7)
      c.restore()
    }
    c.restore()
  }
}
function checkmark(c: Pen, x: number, y: number) {
  oval(c, x, y, 10, 10, '#17855f', 1.8, paper)
  line(c, [x - 5, y, x - 1, y + 4, x + 5, y - 4], 2.4, paper)
}

function objectives(c: Pen, g: Game) {
  const { level, ride, time } = g
  const rules = level.objectives
  if (!rules) return
  c.save()
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (const [i, gate] of (rules.checkpoints ?? []).entries()) {
    const hit = ride?.objectives.active.get(gate.id)
    const active = hit !== undefined
    const violet = active
      ? { rim: '#7144ba', light: '#e5fff4', edge: '#513785', wash: '#67edc3' }
      : { rim: '#8746d5', light: '#c494ff', edge: '#603297', wash: '#ac7bef' }
    const frame = portalFrame(gate, 'goal', time, active ? ride!.elapsed - hit : -1)
    paintPortal(c, frame, false, violet)
    paintPortal(c, frame, true, violet)
    const y = gate.y - gate.ry - 12
    if (active) checkmark(c, gate.x, y)
    else if (rules.ordered) {
      oval(c, gate.x, y, 10, 10, '#7044b3', 1.6, paper)
      c.fillStyle = paper
      c.font = '700 14px Nunito'
      c.fillText(String(i + 1), gate.x, y + 1)
    }
  }
  for (const id of new Set([...(rules.requiredBricks ?? []), ...(rules.jumpTargets ?? [])])) {
    const jump = rules.jumpTargets?.includes(id)
    const block = level.platforms.find((b) => b.id === id)
    const top = block ? topEdge(block) : level.meshes.find((m) => m.id === id)!.top
    const a = top[Math.floor((top.length - 1) / 2)],
      b = top[Math.floor(top.length / 2)]
    const x = (a.x + b.x) / 2,
      y = (a.y + b.y) / 2 + 11
    if (jump ? ride?.objectives.landed.has(id) : ride?.objectives.touched.has(id)) {
      checkmark(c, x, y)
    } else if (jump) {
      c.beginPath()
      c.roundRect(x - 28, y - 10, 56, 20, 8)
      c.fillStyle = ink
      c.fill()
      c.font = 'italic 700 16px "Barlow Condensed"'
      c.fillStyle = paper
      c.fillText('JUMP', x + 6, y + 1)
      line(c, [x - 21, y + 4, x - 14, y - 4, x - 14, y + 2, x - 14, y - 4, x - 20, y - 4], 2, '#ffcd52')
    } else {
      oval(c, x, y, 9.5, 9.5, '#ffcc4d', 1.7, ink)
      oval(c, x, y, 4, 4, ink)
    }
  }
  c.restore()
}

export class Scene {
  look: Look = original
  private caption?: Caption
  private captionUntil = 0
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly c: Pen
  private readonly back = document.createElement('canvas')
  readonly safeArea = document.getElementById('sar-viewport')!
  private viewportKey = ''
  private scale = 1
  private dx = 0
  private dy = 0
  private resolution = 1
  private art?: HTMLImageElement
  constructor(
    private canvas: HTMLCanvasElement,
    private game: Game,
  ) {
    this.c = canvas.getContext('2d', { alpha: false })!
    this.setGame(game)
  }
  get environmentReady() {
    return !!this.art
  }
  setGame(game: Game) {
    this.game = game
    game.reducedMotion = this.reduced.matches
    this.captionUntil = 0
    this.caption = undefined
    this.art = undefined
    if (!this.resize()) this.paintBackground()
    loadEnvironment(game.level.environment)
      .then((image) => {
        if (this.game !== game) return
        this.art = image
        this.paintBackground()
      })
      .catch((error) => console.error('Failed to load environment', game.level.environment, error))
  }
  resize() {
    // Measure both rectangles in CSS pixels. Only the backing buffers use device pixels.
    const rect = this.canvas.getBoundingClientRect()
    const { width: w, height: h } = rect
    const safe = this.safeArea.getBoundingClientRect()
    if (!w || !h || !safe.width || !safe.height) return false
    const cx = safe.left - rect.left + safe.width / 2
    const cy = safe.top - rect.top + safe.height / 2
    const r = Math.min(devicePixelRatio, 2, Math.sqrt(9000000 / (w * h)))
    const key = [w, h, safe.width, safe.height, cx, cy, r].join('/')
    if (key === this.viewportKey) return false
    this.viewportKey = key
    const s = (this.scale = Math.min(safe.width / WIDTH, safe.height / HEIGHT))
    this.dx = cx - WIDTH * s / 2
    this.dy = cy - HEIGHT * s / 2
    const style = document.documentElement.style
    style.setProperty('--scale', String(s))
    style.setProperty('--safe-cx', cx + 'px')
    style.setProperty('--safe-cy', cy + 'px')
    style.setProperty('--safe-height', safe.height + 'px')
    style.setProperty('--extra-x', (safe.width / s - WIDTH) / 2 + 'px')
    style.setProperty('--extra-y', (safe.height / s - HEIGHT) / 2 + 'px')
    this.resolution = r
    this.back.width = this.canvas.width = Math.round(w * r)
    this.back.height = this.canvas.height = Math.round(h * r)
    this.paintBackground()
    this.c.lineJoin = this.c.lineCap = 'round'
    return true
  }
  private paintBackground() {
    const s = this.scale,
      r = this.resolution
    const bg = this.back.getContext('2d', { alpha: false })!
    bg.setTransform(s * r, 0, 0, s * r, this.dx * r, this.dy * r)
    bg.lineJoin = bg.lineCap = 'round'
    // Cover the outer edges even when the notch is on only one side.
    const mx = Math.max(this.dx, this.back.width / r - this.dx - WIDTH * s)
    const my = Math.max(this.dy, this.back.height / r - this.dy - HEIGHT * s)
    landscape(bg, this.game.level, mx / s, my / s, this.art)
  }
  pointer(e: PointerEvent): Point {
    const rect = this.canvas.getBoundingClientRect()
    return p(
      (e.clientX - rect.left - this.dx) / this.scale,
      (e.clientY - rect.top - this.dy) / this.scale,
    )
  }
  draw(alpha: number) {
    const c = this.c,
      g = this.game,
      { time: t, ride, level, book } = g
    const r = this.resolution,
      s = this.scale
    c.resetTransform()
    c.drawImage(this.back, 0, 0)
    c.setTransform(s * r, 0, 0, s * r, this.dx * r, this.dy * r)
    const reduced = this.reduced.matches
    g.reducedMotion = reduced
    const act = g.reactions
    if (!reduced && ride?.status === 'crashing' && act.major && act.age < 0.145) {
      const strength = 1.7 * (1 - act.age / 0.145)
      const x = strength * Math.sin(act.age * 123)
      const y = strength * Math.cos(act.age * 98)
      c.translate(x, y)
      c.drawImage(
        this.back,
        -this.dx / s,
        -this.dy / s,
        this.back.width / (r * s),
        this.back.height / (r * s),
      )
    }
    const won = ride?.status === 'victory'
    const start = portalFrame(level.start, 'start', t, g.entryAge)
    const goal = portalFrame(level.goal, 'goal', t, won ? t - g.wonAt : -1)
    paintPortal(c, start)
    paintPortal(c, goal)
    objectives(c, g)
    // A fine paper edge separates ink from dark trees, lake water and rooftops.
    const halo = level.environment === 'moonlit' ? '#fffaf0df' : '#fffaf0b0'
    for (const road of book.roads) path(c, road, tuning.inkWidth + 2.6, halo)
    const preview = book.drawing ? book.preview : undefined
    if (preview) path(c, preview, tuning.inkWidth + 2.6, halo)
    for (const [i, road] of book.roads.entries()) {
      if (book.selected === i) path(c, road, 10, '#38bcd955')
      path(c, road, tuning.inkWidth)
    }
    if (preview) path(c, preview, tuning.inkWidth)
    for (const m of level.markers) {
      const hot = g.hover && distance(m, g.hover) < tuning.hover && !ride
      if (hot) oval(c, m.x, m.y, 12, 12, '#26b9ca32')
      oval(c, m.x, m.y, 5.3, 5.3, paper, 2.1, hot ? '#159eae' : ink)
      if (book.roads.some((s) => s[0] === m || s.at(-1) === m)) oval(c, m.x, m.y, 2, 2, ink)
    }
    if (level.coin && !g.viewOnly) paintCoin(c, g, level.coin, () => {
      const wallet = document.getElementById('wallet')!.getBoundingClientRect()
      return p((wallet.left + wallet.width / 2 - this.dx) / s, (wallet.top + wallet.height / 2 - this.dy) / s)
    })
    if (won && !reduced) feedback(c, g)
    if (g.exit < 1) {
      const { x, y } = level.spawn
      const wheelOffset = tuning.base / 2
      const stage = clamp((g.entry - 0.07) / 0.93, 0, 1)
      const remaining = (1 - stage) ** 2 * (1 + 2 * stage)
      const distance =
        (x - level.start.x + level.start.rx + wheelOffset + tuning.radius + 10) * remaining
      const coast = Math.sin(stage * Math.PI)
      const axle = x - distance
      const spin = -distance / tuning.radius
      const bike = ride?.sample(alpha) ?? [
        { x: axle, y, angle: 0 },
        { x: axle - wheelOffset, y, angle: spin },
        { x: axle + wheelOffset, y, angle: spin },
      ]
      let crank = ride?.crank ?? 0.5 - distance / 39
      let body =
        ride?.posture ??
        pose(
          crank,
          coast * 2.8,
          Math.sin(t * 2.5) * 0.78 * (g.entry === 1 ? 1 : coast) + coast * Math.sin(crank * 2),
          0,
        )
      c.save()
      if (g.entry < 1) clipEntrance(c, start)
      const offset = act.fallOffset
      if (offset && !reduced) c.translate(offset.x, offset.y)
      if (won && ride) {
        // Only after the physical gate hit, continue the last wheel and pedal
        // motion while the whole articulated bike recedes into the gold opening.
        const progress = g.exit
        const depth = progress * progress * (3 - 2 * progress)
        const size = 1 - depth
        const drift = 1 - (1 - progress) ** 3
        const center = bike[0]
        const travel = drift * clamp(ride.velocity.x * 0.15, 12, 66)
        crank += travel / 42
        body = pose(crank, 0, -2 * Math.sin(Math.PI * progress), depth)
        for (const wheel of bike.slice(1)) wheel.angle += travel / tuning.radius
        c.translate(
          center.x * size + goal.x * depth + 13 * Math.sin(Math.PI * progress) * size,
          center.y * size + goal.y * depth - 10 * Math.sin(Math.PI * progress),
        )
        c.rotate(-0.22 * Math.sin(Math.PI * progress))
        c.scale(size, size)
        c.translate(-center.x, -center.y)
      }
      cyclist(
        c,
        bike,
        body,
        g.scarf,
        crank,
        t,
        ride?.expression ?? 'calm',
        won ? Math.min(1, g.exit * 4) : 0,
        ride?.limbs ?? [],
        this.look,
        won ? undefined : act,
        reduced,
      )
      c.restore()
    }
    paintPortal(c, start, true)
    paintPortal(c, goal, true)
    if (ride && !won && !g.result) {
      if (!reduced && ride.status === 'crashing') impactArt(c, g)
      if (!reduced && ride.stunt) stuntAccent(c, g)
      feedback(c, g)
    }
    if (won) goldenSketch(c, g)
    if (!won && !g.result && g.speech && g.speechUntil > t && g.entry >= 1 && !book.drawing) {
      // Pick once. Never move a line to chase the cursor or pop it back up mid-sentence.
      if (this.captionUntil !== g.speechUntil) {
        this.captionUntil = g.speechUntil
        c.save()
        c.font = '700 21px Caveat'
        const width = c.measureText(g.speech).width + 31
        c.restore()
        const room = g.speechUntil - t
        const slot = room >= Math.max(0.7, g.speech.length * 0.05) && bubbleSlot(g, width, won)
        this.caption = slot ? { ...slot, width } : undefined
      }
      const q = g.hover,
        b = this.caption
      if (b && q && q.x > b.left - 25 && q.x < b.left + b.width + 25 && q.y > b.y - 77 && q.y < b.y + 25)
        this.caption = undefined
      if (this.caption) bubble(c, g.speech, this.caption)
    }
  }
}
