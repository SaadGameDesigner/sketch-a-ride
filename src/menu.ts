import type { LevelManager } from './levels/manager'
import type { Sound } from './audio/sound'
import { cyclist } from './art/cyclist'
import { pose, Scarf } from './character/pose'
import { tuning } from './core/config'
import './menu.css'

const button = (id: string) => document.getElementById(id) as HTMLButtonElement

export function mainMenu(levels: LevelManager, audio: Sound, openColors: () => void, enter: () => void, direct = false) {
  const playfield = document.querySelector('main')!
  const menu = document.getElementById('main-menu')!
  const settings = document.querySelector<HTMLDialogElement>('#settings')!
  const wallet = button('menu-wallet')
  const play = button('play')
  const soundSwitch = button('sound-switch')
  const musicSwitch = button('music-switch')
  const gear = button('settings-open')
  const sliders = (['music', 'effects', 'voice'] as const).map((channel) => {
    const input = document.querySelector<HTMLInputElement>('#volume-' + channel)!
    const label = input.parentElement!.querySelector('output')!
    input.value = String(audio.volume[channel])
    label.value = input.value + '%'
    input.oninput = () => {
      audio.unlock()
      audio.setVolume(channel, input.valueAsNumber)
      label.value = input.value + '%'
    }
    input.onchange = () => {
      if (channel === 'voice') audio.play('voice.heh', 0, true)
      if (channel === 'effects') audio.play('ui.press')
    }
    return input
  })
  const amount = wallet.querySelector('b')!
  const ctx = document.querySelector<HTMLCanvasElement>('#menu-rider')!.getContext('2d')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const road = document.getElementById('cover-road')!
  const pencil = document.getElementById('cover-pencil')!
  const flecks = document.getElementById('sketch-flecks')!
  const streaks = document.getElementById('wind-lines')!
  const birds = document.querySelectorAll<SVGPathElement>('.flock path')
  const flock = [
    [143, 298, 16],
    [123, 319, 12],
    [193, 281, 13],
    [1108, 186, 14],
    [1144, 202, 11],
  ]
  const scarf = new Scarf()
  const wind = { x: 180, y: 0 }
  for (let i = 0; i < 90; i++) scarf.tick(wind)
  document
    .getElementById('cover-title')!
    .append(document.querySelector('#home-logo svg')!.cloneNode(true))
  let time = 0,
    last = 0,
    remainder = 0

  function switches() {
    soundSwitch.setAttribute('aria-checked', String(audio.enabled))
    musicSwitch.setAttribute('aria-checked', String(audio.musicEnabled))
    sliders[0].disabled = !audio.musicEnabled
  }
  function sync() {
    amount.textContent = String(levels.progress.wallet)
    wallet.setAttribute('aria-label', levels.progress.wallet + ' coins. Rider colors')
    switches()
  }
  function show() {
    playfield.inert = true
    menu.hidden = false
    sync()
    last = 0
  }
  function press() {
    audio.unlock()
    audio.play('ui.press')
  }
  play.onclick = () => {
    audio.reset()
    press()
    menu.hidden = true
    playfield.inert = false
    enter()
  }
  function showShop() {
    press()
    openColors()
  }
  button('menu-shop').onclick = showShop
  wallet.onclick = showShop
  gear.onclick = () => {
    press()
    switches()
    settings.showModal()
  }
  soundSwitch.onclick = () => {
    audio.toggle()
    switches()
    audio.play('ui.press')
  }
  musicSwitch.onclick = () => {
    audio.toggleMusic()
    switches()
    press()
  }
  button('settings-done').onclick = () => {
    press()
    settings.close()
  }
  settings.onclose = () => gear.focus({ preventScroll: true })

  function drawSky(t: number) {
    birds.forEach((bird, i) => {
      const [cx, cy, w] = flock[i]
      const x = cx + 34 * Math.sin(t * 0.54 + (i < 3 ? 0 : 2))
      const y = cy + 7 * Math.sin(t * 1.25 + i)
      const lift = 4 + 4 * Math.sin(t * 4.3 + i * 2)
      bird.setAttribute(
        'd',
        `M${x - w} ${y - lift}q${w * 0.56} -3 ${w} ${lift}q${w * 0.44} ${-lift - 3} ${w} ${-lift}`,
      )
    })
  }

  // Roll the paper under the rider, pinning the ends to the starting dot and pencil tip.
  function drawTrail(t: number) {
    const stroke = (t * 0.68) % 1
    const tipX = 1007 + 30 * Math.cos(t * 1.55) + 4 * Math.sin(stroke * Math.PI * 2)
    const tipY = 365 + 14 * Math.sin(t * 2.1)
    const flick = Math.min(1, stroke * 2.6)
    flecks.setAttribute('transform', `translate(${tipX} ${tipY}) scale(${0.5 + flick})`)
    flecks.style.opacity = String(Math.sin(flick * Math.PI) * 0.68)
    pencil.setAttribute(
      'transform',
      `translate(${tipX} ${tipY}) rotate(${-41 + 5 * Math.sin(t * 1.95)})`,
    )
    function height(x: number) {
      const u = x - 640 + t * 216
      const y = 428 - 17 * Math.cos((u * Math.PI) / 238) + 4 * Math.sin(u * 0.022)
      if (x < 310) return y + (411 - y) * ((310 - x) / 150) ** 2
      if (x > 840) return y + (tipY - y) * ((x - 840) / (tipX - 840)) ** 2
      return y
    }
    const n = 36
    const step = (tipX - 160) / n
    let d = 'M160 411'
    for (let i = 0; i < n; i++) {
      const x = 160 + i * step
      const y1 = height(x + step)
      const mid = 2 * height(x + step / 2) - (height(x) + y1) / 2
      d += `Q${x + step / 2} ${mid} ${x + step} ${y1}`
    }
    road.setAttribute('d', d)
    return height
  }

  // The cover borrows the actual rider and animation, never the physics world.
  function draw(now: number) {
    const dt = last ? Math.min(0.06, (now - last) / 1000) : 0
    last = now
    if (!reduced.matches) {
      time += dt
      remainder += dt
      while (remainder >= tuning.step) {
        scarf.tick(wind)
        remainder -= tuning.step
      }
    }
    drawSky(time)
    const height = drawTrail(time)
    const crank = 0.52 + time * 3.3
    const half = tuning.base / 2
    const size = 1.91
    const radius = tuning.radius * size
    const span = half * size
    const x = 640 + 29 * Math.sin(time * 1.26)
    const spin = (time * 216 + x - 640) / radius

    // Sample the same curve under both tires, offsetting their centers along the road normal.
    function axleY(at: number) {
      const slope = (height(at + 1) - height(at - 1)) / 2
      return height(at) - radius * Math.hypot(1, slope)
    }
    const angle = Math.atan2(axleY(x + span) - axleY(x - span), 2 * span)
    const dx = span * Math.cos(angle)
    const y = (axleY(x - dx) + axleY(x + dx)) / 2
    let lines = ''
    for (let i = 0; i < 3; i++) {
      const phase = (time * 1.8 + i * 0.37) % 1
      const length = (i === 1 ? 44 : 29) * Math.sin(phase * Math.PI)
      lines += `M${x - 114 - phase * 55} ${y - 73 + i * 12 - 110 * Math.sin(angle)}h${-length}`
    }
    streaks.setAttribute('d', lines)

    ctx.resetTransform()
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    ctx.translate(2 * (x - 440), 2 * (y - 194))
    ctx.rotate(angle)
    ctx.scale(size * 2, size * 2)
    ctx.lineCap = ctx.lineJoin = 'round'
    const bike = [
      { x: 0, y: 0, angle: 0 },
      { x: -half, y: 0, angle: spin },
      { x: half, y: 0, angle: spin },
    ]
    cyclist(
      ctx,
      bike,
      pose(crank, 1.5, Math.sin(crank * 2) * 0.6 + Math.sin(time * 2.35) * 0.7, 0),
      scarf,
      crank,
      time,
      'calm',
      0,
      [],
      levels.progress.equipped,
    )
  }
  if (!levels.preview && !direct) show()
  return {
    get visible() {
      return !menu.hidden
    },
    show,
    sync,
    draw,
    play,
  }
}
