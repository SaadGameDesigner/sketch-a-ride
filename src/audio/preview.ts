import '../style.css'
import './preview.css'
import type { Channel, Loop } from './engine'
import type { Effect } from './effects'
import type { Voice } from './voice'
import { bpm, type MusicState } from './theme'
import { Sound } from './sound'

const audio = new Sound(false)
audio.toggleMusic()
const names: Record<Effect | Loop | Voice, string> = {
  'pencil.draw': 'Pencil',
  'pencil.pin': 'Pin',
  'pencil.erase': 'Eraser',
  'pencil.clear': 'Clear',
  'pencil.undo': 'Undo',
  'ink.low': 'Low ink',
  'ink.empty': 'Empty ink',
  'bike.bell': 'Bell',
  'bike.pedal': 'Pedal',
  'bike.roll': 'Tires',
  'bike.wind': 'Wind',
  'bike.strain': 'Uphill',
  'bike.takeoff': 'Takeoff',
  'bike.rotate': 'Rotation',
  'bike.land': 'Soft landing',
  'bike.hardLand': 'Hard landing',
  'bike.stunt': 'Stunt',
  'crash.faceplant': 'Faceplant',
  'crash.helmet': 'Helmet',
  'crash.fall': 'Missing road',
  'crash.flip': 'Failed flip',
  'crash.disaster': 'Disaster',
  'voice.hmm': 'Hmm?',
  'voice.huh': 'Huh?',
  'voice.woohoo': 'Woohoo!',
  'voice.heh': 'Heh!',
  'voice.panic': 'Aaaah!',
  'voice.oof': 'Oof!',
  'voice.dizzy': 'Uhhh…',
  'voice.effort': 'Nnngh!',
  'voice.yippee': 'Yippee!',
  'voice.aww': 'Aww…',
  'portal.blue': 'Blue entrance',
  'portal.violet': 'Violet checkpoint',
  'portal.gold': 'Gold victory',
  'portal.retry': 'Fast retry',
  'ui.press': 'Button',
  'ui.equip': 'Equip',
  'wallet.pickup': 'Coin pickup',
  'wallet.payout': 'Payout',
  'wallet.purchase': 'Purchase',
}
const states: MusicState[] = [
  'menu',
  'drawing',
  'riding',
  'airborne',
  'crash',
  'retry',
  'victory',
  'shop',
]
const channels: Channel[] = ['music', 'effects', 'voice']
const textures: Loop[] = ['pencil.draw', 'bike.roll', 'bike.wind']
const lab = document.createElement('div')
lab.id = 'audio-lab'
document.title = 'Audio Preview · Sketch a Ride'
document.body.replaceChildren(lab)
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
const slider = (id: string, title: string, value: number, max = 100) => `
  <label>${title}<input type="range" min="0" max="${max}" value="${value}" id="mix-${id}"><output>${value}${max === 100 ? '%' : ''}</output></label>`
const groups = [
  ['Voice', 'voice'],
  ['Crashes', 'crash'],
  ['Bicycle', 'bike'],
  ['Drawing', 'pencil', 'ink'],
  ['Portals', 'portal'],
  ['UI and Economy', 'ui', 'wallet'],
]
lab.innerHTML = `
<header><div><small>Sketch a Ride</small><h1>Audio Preview</h1></div><a href="./">Back to game</a></header>
<div class="workspace">
<aside>
  <h2>Listening mix</h2>
  ${channels.map((k) => slider(k, cap(k), audio.volume[k])).join('')}
  <button id="music-toggle" aria-pressed="false">Music off</button>
  <hr>
  <h2>Loop speed</h2>
  ${slider('speed', 'px/s', 370, 800)}
  <p>Tap Pencil, Tires or Wind to start a loop. Tap again to stop.</p>
  <hr>
  <h2>Timing check</h2>
  <button class="primary" id="demo">Ride → Faceplant → Retry</button>
  <button id="silence">Stop All</button>
  <p id="now" role="status">Ready to play</p>
  <p>Temporary mix only. Your game save stays untouched.</p>
</aside>
<div class="groups">
${groups
  .map(
    ([title, ...prefixes]) => `
  <section>
    <div class="heading"><h2>${title}</h2>
    ${title === 'Voice' ? '<label>Variation <select id="variant"><option value="0">1</option><option value="1">2</option><option value="2">3</option></select></label>' : ''}</div>
    <div class="samples">${Object.entries(names)
      .filter(([id]) => prefixes.includes(id.split('.')[0]))
      .map(([id, label]) => `<button data-cue="${id}" title="${id}">${label}</button>`)
      .join('')}</div>
  </section>`,
  )
  .join('')}
<section><div class="heading"><h2>Music</h2><small>${bpm} BPM · 32 bars</small></div>
  <div class="samples">${states.map((state) => `<button data-state="${state}">${cap(state)}</button>`).join('')}</div>
</section>
</div></div>`

const find = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const current = find('now')
const music = find('music-toggle')
const variant = () => Number(find<HTMLSelectElement>('variant').value)
const speed = () => Number(find<HTMLInputElement>('mix-speed').value)
let state: MusicState = 'menu'
let loop: Loop | undefined
let timers: number[] = []
function refresh() {
  music.textContent = audio.musicEnabled ? 'Music on' : 'Music off'
  music.setAttribute('aria-pressed', String(audio.musicEnabled))
  for (const button of lab.querySelectorAll<HTMLButtonElement>('[data-state]'))
    button.setAttribute('aria-pressed', String(audio.musicEnabled && button.dataset.state === state))
  for (const button of lab.querySelectorAll<HTMLButtonElement>('[data-cue]'))
    if (textures.includes(button.dataset.cue as Loop))
      button.setAttribute('aria-pressed', String(button.dataset.cue === loop))
}
function stage(next: MusicState) {
  state = next
  audio.mix(next)
  refresh()
}
function stopActions() {
  for (const timer of timers) window.clearTimeout(timer)
  timers = []
  loop = undefined
  audio.reset()
  refresh()
}
function stopAll() {
  if (audio.musicEnabled) audio.toggleMusic()
  stopActions()
  current.textContent = 'Stopped'
}
for (const channel of channels) {
  const input = find<HTMLInputElement>('mix-' + channel)
  input.oninput = () => {
    audio.unlock()
    audio.setVolume(channel, input.valueAsNumber)
    input.nextElementSibling!.textContent = input.value + '%'
  }
}
find('mix-speed').oninput = () => {
  find('mix-speed').nextElementSibling!.textContent = String(speed())
  if (loop) audio.texture(loop, speed(), true)
}
for (const button of lab.querySelectorAll<HTMLButtonElement>('[data-cue]')) {
  const id = button.dataset.cue as keyof typeof names
  button.onclick = () => {
    audio.unlock()
    if (timers.length) stopActions()
    if (id === 'pencil.draw' || id === 'bike.roll' || id === 'bike.wind') {
      if (loop) audio.texture(loop, 0)
      loop = loop === id ? undefined : id
      if (loop) audio.texture(loop, speed(), true)
      refresh()
      current.textContent = loop ? names[loop] + ' loop' : 'Loop stopped'
    } else {
      audio.play(id, id.startsWith('voice.') ? variant() : 1, true)
      current.textContent = names[id]
    }
  }
}
for (const button of lab.querySelectorAll<HTMLButtonElement>('[data-state]')) {
  button.onclick = () => {
    audio.unlock()
    if (timers.length) stopActions()
    if (!audio.musicEnabled) audio.toggleMusic()
    stage(button.dataset.state as MusicState)
    if (state === 'victory') audio.play('portal.gold', 1, true)
    current.textContent = 'Music · ' + cap(state)
  }
}
music.onclick = () => {
  audio.unlock()
  audio.toggleMusic()
  refresh()
  current.textContent = music.textContent
}
find('silence').onclick = stopAll
find('demo').onclick = () => {
  audio.unlock()
  stopActions()
  const after = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms))
  current.textContent = 'Ride'
  stage('riding')
  audio.play('bike.bell', 1, true)
  audio.texture('bike.roll', speed())
  for (const ms of [315, 650, 960]) after(ms, () => audio.play('bike.pedal', 1, true))
  after(1220, () => {
    audio.texture('bike.roll', 0)
    stage('crash')
    current.textContent = 'Faceplant'
    audio.play('crash.faceplant', 1, true)
  })
  after(1290, () => audio.play('voice.oof', variant(), true))
  after(2220, () => {
    current.textContent = 'Retry'
    audio.reset()
    stage('retry')
    audio.play('portal.retry', 1, true)
  })
  after(2520, () => {
    stage('drawing')
    timers = []
    current.textContent = 'Ready to draw'
  })
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') stopAll()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopActions()
})
refresh()
