import { clamp } from '../core/math'
import { passage } from '../core/config'
import type { Portal } from '../levels/level'
import { oval, random, type Pen } from './pen'

type Gate = 'start' | 'goal'
const colors = {
  start: { rim: '#0baec7', light: '#58ddea', edge: '#157d9e', wash: '#77dee8' },
  goal: { rim: '#f09c1d', light: '#ffcd4e', edge: '#ce7119', wash: '#ffd579' },
}
const tau = Math.PI * 2
const roll = random(5329)
// Stable seeds, analytical motion. No particle buffers accumulate across retries.
const motes = Array.from({ length: 30 }, () => ({
  a: roll() * tau,
  delay: roll(),
  speed: 0.32 + roll() * 0.27,
  reach: 8 + roll() * 21,
  radius: 0.8 + roll() * 1.35,
}))

function arc(c: Pen, rx: number, ry: number, a: number, length: number, width: number, color: string) {
  c.beginPath()
  c.ellipse(0, 0, rx, ry, 0, a, a + length)
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke()
}
function glint(c: Pen, x: number, y: number, r: number, color: string) {
  c.beginPath()
  c.moveTo(x, y - r * 1.25)
  c.quadraticCurveTo(x + r * 0.1, y - r * 0.12, x + r, y)
  c.quadraticCurveTo(x + r * 0.1, y + r * 0.12, x, y + r * 1.25)
  c.quadraticCurveTo(x - r * 0.1, y + r * 0.12, x - r, y)
  c.quadraticCurveTo(x - r * 0.1, y - r * 0.12, x, y - r * 1.25)
  c.fillStyle = color
  c.fill()
}

export function portalFrame(gate: Portal, kind: Gate, time: number, age: number) {
  const start = kind === 'start'
  const duration = start ? passage.entrySeconds : passage.exitSeconds
  const progress = clamp(age / duration, 0, 1)
  const charge = Math.sin(progress * Math.PI)
  const rx = gate.rx * (1 + 0.021 * Math.sin(time * 2.5) + charge * 0.34)
  const ry = gate.ry * (1 + charge * 0.055)
  return { x: gate.x, y: gate.y + gate.ry - ry, rx, ry, kind, time, age, charge }
}
type Frame = ReturnType<typeof portalFrame>

// Show only the portion of the moving rig that has crossed the curved blue surface.
export function clipEntrance(c: Pen, gate: Frame) {
  const { x, y, rx, ry } = gate
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, -Math.PI / 2, Math.PI / 2, true)
  c.lineTo(x + 300, y + ry)
  c.lineTo(x + 300, y - ry)
  c.closePath()
  c.clip()
}

export function paintPortal(c: Pen, g: Frame, front = false, palette = colors[g.kind]) {
  const { x, y, rx, ry, time, charge, kind, age } = g
  const blue = kind === 'start',
    direction = blue ? 1 : -1
  const { rim, light, edge, wash } = palette
  const spin = direction * time * 1.8 + 0.6
  c.save()
  c.translate(x, y)
  if (!front) {
    // A translucent ink wash, with ripples traveling out of blue and into gold.
    oval(c, 0, 0, rx, ry, wash + '32', 2.1, rim)
    oval(c, 0, 0, rx - 3, ry - 5, '', 1.1, light)
    c.save()
    c.beginPath()
    c.ellipse(0, 0, rx - 2, ry - 2, 0, 0, tau)
    c.clip()
    for (let i = 0; i < 3; i++) {
      const phase = (time * 0.49 + i / 3) % 1
      const k = 0.1 + 0.9 * (blue ? phase : 1 - phase)
      c.globalAlpha = Math.sin(phase * Math.PI) * (0.38 + charge * 0.41)
      oval(c, Math.sin(spin + phase * 3) * 2, 0, rx * k, ry * k, '', 1.15 + charge, light)
    }
    for (let i = 0; i < 3; i++) {
      const a = spin * 0.8 + (i * tau) / 3
      c.beginPath()
      for (let j = 0; j <= 30; j++) {
        const s = j / 30
        c.lineTo(rx * s * Math.cos(a - 2 * s), ry * s * Math.sin(a - 2 * s))
      }
      c.strokeStyle = wash
      c.globalAlpha = 0.34 + charge * 0.42
      c.lineWidth = 1.6 + charge
      c.stroke()
    }
    c.restore()
    for (let i = 0; i < 2; i++) {
      const phase = (time * 0.58 + i * 0.5) % 1
      const d = (blue ? phase : 1 - phase) * 12
      c.globalAlpha = 0.37 * Math.sin(phase * Math.PI)
      arc(c, rx + d + 1, ry + d * 0.56, spin * 0.5 + i * Math.PI, 4.8, 1.15, rim)
    }
    c.globalAlpha = 1
    for (let i = 0; i < 3; i++) {
      const a = spin + (i * tau) / 3
      arc(c, rx + 1.8, ry + 1, a, 0.88, 1.35, light)
      arc(c, rx - 1, ry - 1, a + 0.12, 0.48, 1.6, '#fffdfa')
    }
    // Two short waves from the exact moment the rider breaks the surface.
    for (let i = 0; i < 2; i++) {
      const phase = (age - (blue ? 0.24 : 0.64) - i * 0.13) / 0.58
      if (phase <= 0 || phase >= 1) continue
      const d = 32 * (1 - (1 - phase) ** 2)
      c.globalAlpha = (1 - phase) ** 2
      oval(c, 0, -d * 0.28, rx + d, ry + d * 0.62, '', 2.15, rim)
    }
  } else if (charge > 0.001) {
    // The closer edge passes in front of the wheels and scarf.
    c.globalAlpha = Math.min(1, charge * 2)
    arc(c, rx, ry, blue ? Math.PI / 2 : -Math.PI / 2, Math.PI, 4.5, light)
    arc(c, rx, ry, blue ? Math.PI / 2 : -Math.PI / 2, Math.PI, 1.9, '#fffdf5')
  }

  for (const [i, m] of motes.entries()) {
    if ((i % 4 === 0) !== front) continue
    const phase = (time * m.speed + m.delay) % 1
    const life = Math.sin(phase * Math.PI)
    const dist = (blue ? phase : 1 - phase) * m.reach
    const a = m.a + direction * (phase * 0.88 + time * 0.17)
    const px = Math.cos(a) * (rx + dist),
      py = Math.sin(a) * (ry + dist * 0.45) - dist * 0.27
    const size = m.radius * life * (1 + 0.38 * charge)
    c.globalAlpha = life * 0.93
    const color = i % 3 === 0 ? edge : i % 3 === 1 ? rim : light
    if (i % 5 === 0) glint(c, px, py, 2.65 * size, color)
    else oval(c, px, py, size, size, color)
  }

  if (front) {
    const burst = age - (blue ? 0.24 : 0.68)
    for (const [i, m] of motes.entries()) {
      const phase = (burst - 0.14 * m.delay) / (0.42 + m.speed * 0.52)
      if (phase <= 0 || phase >= 1) continue
      const dist = (1 - (1 - phase) ** 3) * (12 + m.reach * 1.6)
      const px = Math.cos(m.a) * (rx * 0.48 + dist)
      const py = Math.sin(m.a) * (ry * 0.6 + dist * 0.5) - 16 * phase + 10 * phase * phase
      c.globalAlpha = (1 - phase) ** 1.25
      if (i % 3 === 0) glint(c, px, py, m.radius * 3.2, rim)
      else {
        c.beginPath()
        c.moveTo(px, py)
        c.lineTo(px - Math.cos(m.a) * 9 * (1 - phase), py - Math.sin(m.a) * 6 * (1 - phase))
        c.strokeStyle = i % 2 ? light : rim
        c.lineWidth = m.radius * 1.35
        c.stroke()
      }
    }
    if (burst >= 0 && burst < 0.46) {
      const strength = Math.sin((Math.PI * burst) / 0.46)
      c.globalAlpha = strength
      glint(c, 0, 0, 16 * strength, light)
      glint(c, 0, 0, 10 * strength, '#fffef6')
    }
  }
  c.restore()
}
