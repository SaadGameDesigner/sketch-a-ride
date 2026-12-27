import type { Game } from '../core/game'
import { ink, paper, HEIGHT, WIDTH, tuning, red } from '../core/config'
import { clamp, distance, point as p, type Point } from '../core/math'
import { pose } from '../character/pose'
import { cyclist } from './cyclist'
import { landscape, loadEnvironment } from './landscape'
import { clipEntrance, paintPortal, portalFrame } from './portals'
import { line, oval, path, type Pen } from './pen'

function bubble(c: Pen, text: string, x: number, y: number) {
  c.save()
  c.font = '700 21px Caveat'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const w = c.measureText(text).width + 31
  const left = clamp(x - w / 2, 12, WIDTH - w - 12)
  const tip = clamp(x, left + 19, left + w - 19)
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
export class Scene {
  private readonly c: Pen
  private readonly back = document.createElement('canvas')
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
    this.art = undefined
    this.resize()
    loadEnvironment(game.level.environment)
      .then((image) => {
        if (this.game !== game) return
        this.art = image
        this.paintBackground()
      })
      .catch((error) => console.error('Failed to load environment', game.level.environment, error))
  }
  resize() {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight
    const s = (this.scale = Math.min(w / WIDTH, h / HEIGHT))
    this.dx = (w - WIDTH * s) / 2
    this.dy = (h - HEIGHT * s) / 2
    document.documentElement.style.setProperty('--scale', String(s))
    const r = (this.resolution = Math.min(devicePixelRatio, 2, Math.sqrt(9000000 / (w * h))))
    this.back.width = this.canvas.width = Math.round(w * r)
    this.back.height = this.canvas.height = Math.round(h * r)
    this.paintBackground()
    this.c.lineJoin = this.c.lineCap = 'round'
  }
  private paintBackground() {
    const s = this.scale,
      r = this.resolution
    const bg = this.back.getContext('2d', { alpha: false })!
    bg.setTransform(s * r, 0, 0, s * r, this.dx * r, this.dy * r)
    bg.lineJoin = bg.lineCap = 'round'
    landscape(bg, this.game.level, this.dx / s, this.dy / s, this.art)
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
    const won = ride?.status === 'victory'
    const start = portalFrame(level.start, 'start', t, g.entryAge)
    const goal = portalFrame(level.goal, 'goal', t, won ? t - g.wonAt : -1)
    paintPortal(c, start)
    paintPortal(c, goal)
    // Review art only. No trigger, teleport, or change to the victory check.
    if (import.meta.env.DEV && level.templatePreview && level.objectives?.checkpoints) {
      const violet = { rim: '#8746d5', light: '#c494ff', edge: '#603297', wash: '#ac7bef' }
      for (const gate of level.objectives.checkpoints) {
        const frame = portalFrame(gate, 'goal', t, -1)
        paintPortal(c, frame, false, violet)
        paintPortal(c, frame, true, violet)
      }
    }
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
    if (won) feedback(c, g)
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
      )
      c.restore()
    }
    paintPortal(c, start, true)
    paintPortal(c, goal, true)
    if (ride && !won && !g.result) feedback(c, g)
    if (!g.result && g.speech && g.speechUntil > t && g.entry >= 1) {
      if (won) bubble(c, g.speech, level.goal.x, level.goal.y - 100)
      else bubble(c, g.speech, level.spawn.x + 3, level.spawn.y - 117)
    }
  }
}
