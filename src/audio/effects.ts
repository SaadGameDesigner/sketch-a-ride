import { random, vary, type Patch } from './engine'
import type { Ride } from '../physics/ride'

export function crashCue(ride: Ride, kind: Ride['cause'] | 'disaster' = ride.cause) {
  switch (kind) {
    case 'climb':
      return 'voice.effort'
    case 'helmet':
      return 'crash.helmet'
    case 'flip':
      return 'crash.flip'
    case 'gap':
    case 'jump':
      return 'crash.fall'
    case 'landing':
    case 'disaster':
      return 'crash.disaster'
    default:
      return 'crash.faceplant'
  }
}

function ring(p: Patch, at: number, weight: number, pitch = 1) {
  const hz = 1328 * pitch
  p.hiss(3900, 2200, 0.048, 0.11 * weight, at, 0.001)
  for (const [ratio, amp, tail] of [
    [1, 0.123, 0.87],
    [1.007, 0.06, 0.68],
    [1.92, 0.047, 0.48],
    [2.71, 0.019, 0.28],
  ]) {
    p.tone(hz * ratio, hz * ratio * 0.998, tail, amp * weight, at, 'sine', 0.002)
  }
}
function rattle(p: Patch, delay: number, weight: number, count: number) {
  let t = delay
  for (let i = 0; i < count; i++) {
    const a = weight * (1 - i / (count + 1))
    const f = (530 + random() * 660) * vary()
    p.hiss(2850, 930, 0.058, 0.25 * a, t, 0.001)
    p.tone(f, f * 0.93, 0.105, 0.096 * a, t, 'triangle', 0.002)
    p.tone(f * 2.07, f * 2.04, 0.093, 0.035 * a, t)
    t += 0.021 + random() * 0.04
  }
}
function thud(p: Patch, delay: number, scale: number, volume = 1) {
  p.tone(208 * scale, 54 * scale, 0.29, 0.36 * volume, delay, 'sine', 0.009)
  p.tone(323 * scale, 95 * scale, 0.15, 0.12 * volume, delay, 'triangle')
  p.hiss(850, 180, 0.19, 0.48 * volume, delay, 0.004)
}
function chime(p: Patch, notes: number[], space: number, volume = 0.116, delay = 0) {
  notes.forEach((hz, i) => {
    p.tone(hz, hz * 0.998, 0.51, volume, delay + i * space)
    p.tone(hz * 2.012, hz * 2, 0.22, volume * 0.22, delay + i * space)
  })
}
function pedal(p: Patch, t: number, weight: number) {
  p.hiss(2300, 700, 0.046, 0.14 * weight, t, 0.001)
  p.tone(480 * vary(0.12), 270, 0.04, 0.054 * weight, t, 'triangle', 0.002)
}
export const patches = {
  'pencil.pin': (p: Patch) => {
    p.hiss(3400, 1500, 0.046, 0.18)
    p.tone(809, 1100, 0.117, 0.118)
  },
  'pencil.erase': (p: Patch) => {
    p.hiss(790, 1660, 0.15, 0.34, 0, 0.032)
    p.hiss(1560, 720, 0.17, 0.31, 0.083, 0.043)
  },
  'pencil.clear': (p: Patch) => {
    p.hiss(2100, 320, 0.34, 0.42, 0, 0.072)
    p.hiss(645, 210, 0.19, 0.29, 0.095, 0.045)
    p.tone(446, 187, 0.12, 0.068, 0.13)
  },
  'pencil.undo': (p: Patch) => {
    p.hiss(850, 2450, 0.15, 0.22)
    p.tone(451, 792, 0.148, 0.094, 0.02, 'triangle', 0.04)
  },
  'ink.low': (p: Patch) => chime(p, [698, 554], 0.083, 0.078),
  'ink.empty': (p: Patch) => {
    p.hiss(2800, 830, 0.11, 0.26)
    p.tone(397, 199, 0.16, 0.123, 0, 'triangle')
    p.tone(286, 131, 0.2, 0.11, 0.096, 'triangle')
  },
  'bike.bell': (p: Patch, weight = 1) => {
    ring(p, 0, weight)
    ring(p, 0.126, weight * 0.78, 1.027)
  },
  'bike.pedal': (p: Patch) => pedal(p, 0, 0.8),
  'bike.strain': (p: Patch) => {
    const f = 570 * vary(0.16)
    p.tone(f, f * 1.45, 0.136, 0.066, 0, 'triangle', 0.049)
    p.tone(f * 1.41, f * 0.78, 0.12, 0.041, 0.068)
    p.hiss(940, 1840, 0.105, 0.093)
  },
  'bike.takeoff': (p: Patch) => p.hiss(370, 2560, 0.34, 0.26, 0, 0.104),
  'bike.rotate': (p: Patch) => {
    p.hiss(620, 2750, 0.27, 0.24, 0, 0.073)
    p.hiss(1700, 375, 0.26, 0.32, 0.125, 0.065)
  },
  'bike.land': (p: Patch, strength = 0.64) => {
    thud(p, 0, 1.24, strength * 0.51)
    p.hiss(340, 940, 0.09, 0.09, 0.025)
  },
  'bike.hardLand': (p: Patch, strength = 0.9) => {
    thud(p, 0, 0.85, strength * 0.82)
    rattle(p, 0.032, strength * 0.74, 4)
  },
  'bike.stunt': (p: Patch) => chime(p, [880, 1175, 1480], 0.068, 0.104),
  'crash.faceplant': (p: Patch) => {
    const k = vary(0.075)
    p.hiss(1930, 280, 0.149, 0.42, 0, 0.036)
    thud(p, 0.059 * k, k)
    rattle(p, 0.116 * k, 1, 6)
    ring(p, 0.65 * vary(0.033), 0.48, 1.11 * k)
  },
  'crash.helmet': (p: Patch) => {
    const f = 414 * vary(0.13)
    p.hiss(1100, 540, 0.121, 0.48)
    p.tone(f, f * 0.68, 0.29, 0.25)
    p.tone(f * 1.72, f * 1.33, 0.21, 0.116)
    for (let i = 0; i < 5; i++) {
      const j = i % 2 === 0
      p.tone(
        f * (j ? 0.58 : 1.07),
        f * (j ? 1.07 : 0.58),
        0.119,
        0.112 * (1 - i * 0.17),
        0.064 + i * 0.067,
        'triangle',
        0.029,
      )
    }
  },
  'crash.fall': (p: Patch) => {
    for (let i = 0; i < 7; i++) pedal(p, 0.05 * i - 0.0018 * i * i, 1.8)
    const k = vary(0.065)
    p.tone(1150 * k, 164, 0.68, 0.124, 0.19, 'sine', 0.13)
    p.tone(1163 * k, 182, 0.65, 0.037, 0.21, 'sine', 0.12)
    p.hiss(1900, 210, 0.65, 0.21, 0.155, 0.085)
  },
  'crash.flip': (p: Patch) => {
    p.hiss(430, 2300, 0.19, 0.39, 0, 0.034)
    p.hiss(1900, 400, 0.24, 0.41, 0.066, 0.043)
    thud(p, 0.135, 0.83 * vary(), 1.15)
    rattle(p, 0.202, 0.85, 5)
  },
  'crash.disaster': (p: Patch) => {
    thud(p, 0.008, 0.8)
    rattle(p, 0.035, 1.12, 9)
    for (const [i, t] of [0.21, 0.48, 0.66, 0.78, 0.855].entries()) {
      p.tone(240 + 17 * i, 83 + 6 * i, 0.198, 0.23 / (i + 1), t, 'sine', 0.005)
      p.hiss(990, 260, 0.078, 0.2 / (i + 1), t)
    }
  },
  'portal.blue': (p: Patch) => {
    p.hiss(475, 1610, 0.64, 0.17, 0, 0.17)
    p.tone(291, 590, 0.53, 0.103, 0, 'sine', 0.082)
    chime(p, [587, 880, 1109], 0.096, 0.065, 0.135)
  },
  'portal.violet': (p: Patch) => chime(p, [988, 1480], 0.046, 0.124),
  'portal.gold': (p: Patch) => {
    // The finish and the musical cadence are one cue.
    chime(p, [440, 554.37, 659.25, 880, 1174.66], 0.095, 0.135)
    p.tone(293.66, 293.66, 0.79, 0.133, 0.36, 'triangle', 0.027)
    p.hiss(890, 4700, 0.56, 0.1, 0.06, 0.22)
  },
  'portal.retry': (p: Patch) => {
    p.hiss(2630, 625, 0.19, 0.24, 0, 0.05)
    p.tone(1030, 389, 0.158, 0.11, 0, 'sine', 0.011)
    p.tone(389, 880, 0.165, 0.1, 0.115, 'sine', 0.025)
  },
  'ui.press': (p: Patch) => {
    p.hiss(2100, 760, 0.043, 0.14)
    p.tone(492, 278, 0.077, 0.098, 0, 'sine', 0.002)
  },
  'ui.equip': (p: Patch) => {
    p.hiss(1350, 840, 0.085, 0.17)
    chime(p, [587, 740], 0.064, 0.084)
  },
  'wallet.pickup': (p: Patch) => {
    p.tone(1010, 1460, 0.122, 0.095)
    p.tone(1515, 1820, 0.142, 0.062, 0.043)
  },
  'wallet.payout': (p: Patch) => {
    rattle(p, 0.01, 0.43, 3)
    chime(p, [1175, 1480, 1760], 0.047, 0.082)
  },
  'wallet.purchase': (p: Patch) => {
    p.hiss(1590, 2500, 0.112, 0.18)
    chime(p, [659, 830, 1318], 0.083, 0.097)
  },
}
export type Effect = keyof typeof patches
