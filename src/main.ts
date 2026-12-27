import './style.css'
import { Game } from './core/game'
import { tuning } from './core/config'
import { Clock } from './core/time'
import { Scene } from './art/scene'
import { Sound } from './audio/sound'
import { one } from './levels/one'
import { clamp, type Point } from './core/math'

const audio = new Sound()
const game = new Game(one, audio)
const { book } = game
const clock = new Clock()
const canvas = document.querySelector('canvas')!
const scene = new Scene(canvas, game)
const button = (id: string) => document.getElementById(id) as HTMLButtonElement
const tools = document.querySelector<HTMLElement>('.tools')!
const controls = document.getElementById('controls')!
const resultNote = document.getElementById('result')!
const resultTitle = document.getElementById('result-title')!
const resultLine = document.getElementById('result-line')!
// One line per loss, kept on the existing note so the tumble stays visible.
const comments = {
  helmet: ['My helmet saved me!', 'Who put that brick there?'],
  wheel: ['Brakes would be nice!', 'That was a short stop.'],
  gap: ['WHERE’S THE ROAD?!', 'You forgot something!'],
  climb: ['TOO STEEP!', 'I need stronger legs!'],
  flip: ['Almost nailed it!', 'Which way is up?'],
  landing: ['Ouch. Both wheels next time!', 'That was a hard landing!'],
  jump: ['A little more runway?', 'So close! One more ride?'],
  tumble: ['I meant to do that.', 'Did anyone see that?'],
}
const turns = new Map<string, number>()
let active: number | undefined
let last = ''
function update() {
  const { state, result } = game
  const key = [state, result, audio.enabled, book.selected, book.roads.length, book.canUndo].join('/')
  if (last === key) return
  last = key
  const idle = game.canDraw
  const showNote = !!result && controls.dataset.result !== result
  resultNote.hidden = !result
  if (result) {
    controls.dataset.result = result
    controls.setAttribute('role', 'dialog')
    controls.setAttribute('aria-labelledby', 'result-title')
    controls.setAttribute('aria-describedby', 'result-line')
    resultTitle.textContent = result === 'win' ? 'You Win!' : 'You Lose!'
    if (showNote && result === 'loss') {
      const cause = game.ride!.cause
      const pool = comments[cause]
      const turn = turns.get(cause) ?? 0
      resultLine.textContent = pool[turn % pool.length]
      turns.set(cause, turn + 1)
    } else if (result === 'win') resultLine.textContent = game.speech
  } else {
    delete controls.dataset.result
    controls.removeAttribute('role')
    controls.removeAttribute('aria-labelledby')
    controls.removeAttribute('aria-describedby')
  }
  const crashing = state === 'crashing'
  const action = result === 'win' ? 'Replay' : crashing || result === 'loss' ? 'Retry' : 'Ride'
  button('ride').hidden = !idle && !result && !crashing
  button('ride').querySelector('span')!.textContent = action
  button('ride').title = action + ' (Space or right click)'
  button('stop').hidden = !game.canStop
  button('clear').hidden = !idle
  button('edit').hidden = !result && !crashing
  if (showNote) button('ride').focus({ preventScroll: true })
  button('undo').hidden = !idle || !book.canUndo
  button('sound').setAttribute('aria-pressed', String(audio.enabled))
  tools.hidden = state !== 'editing'
  canvas.style.cursor = idle ? '' : 'default'
  button('announcement').textContent =
    state === 'victory' ? 'Level complete' : (game.ride?.reason ?? state)
}
function release() {
  if (active !== undefined && canvas.hasPointerCapture(active)) canvas.releasePointerCapture(active)
  active = undefined
}
function start() {
  if (game.state === 'riding' || game.state === 'entering') return
  release()
  game.start()
  update()
}
function clear() {
  if (!game.canDraw) return
  release()
  book.cancel()
  book.clear()
  audio.play('eraser')
}
function undo() {
  if (!game.canDraw) return
  release()
  book.cancel()
  book.undo()
  audio.play('eraser')
}
function erase() {
  book.erase()
  audio.play('eraser')
}
function placeTools(q: Point) {
  tools.style.left = clamp(q.x, 100, 1180) + 'px'
  tools.style.top = clamp(q.y - 25, 119, 595) + 'px'
}
function bind(id: string, fn: () => void) {
  button(id).addEventListener('click', () => {
    audio.unlock()
    fn()
    audio.play('press')
    update()
  })
}
bind('ride', start)
bind('stop', () => game.edit())
bind('edit', () => game.edit())
bind('clear', clear)
bind('sound', () => audio.toggle())
bind('undo', undo)
bind('erase', erase)
bind('deselect', () => {
  book.selected = -1
})
const area = document.querySelector('main')!
area.addEventListener('contextmenu', (e) => e.preventDefault())
area.addEventListener('mousedown', (e) => {
  if (e.button !== 2) return
  e.preventDefault()
  audio.unlock()
  start()
})
canvas.addEventListener('pointerdown', (e) => {
  audio.unlock()
  if (e.pointerType === 'pen' && e.button === 2) {
    e.preventDefault()
    start()
    return
  }
  if (e.button !== 0 || active !== undefined || !game.canDraw) return
  active = e.pointerId
  canvas.setPointerCapture(active)
  game.hover = scene.pointer(e)
  game.begin(game.hover, !e.shiftKey, e.pointerType === 'touch' ? 23 : tuning.snap)
  if (book.nearby(game.hover) && !e.shiftKey) audio.play('snap')
  update()
})
canvas.addEventListener('pointermove', (e) => {
  if (active === e.pointerId && e.button === 2 && e.buttons & 2) {
    start()
    return
  }
  if (!game.canDraw) return
  if (active !== undefined && active !== e.pointerId) return
  game.hover = scene.pointer(e)
  if (active === e.pointerId) {
    const samples = e.getCoalescedEvents?.()
    for (const event of samples?.length ? samples : [e])
      if (book.move(scene.pointer(event))) audio.play('snap')
    audio.play('pencil')
  }
})
canvas.addEventListener('pointerup', (e) => {
  if (e.pointerId !== active) return
  const q = scene.pointer(e)
  book.finish(q)
  release()
  if (e.pointerType === 'touch') game.hover = undefined
  if (book.selected >= 0) placeTools(q)
  else if (book.nearby(q) && !e.shiftKey) audio.play('snap')
  update()
})
canvas.addEventListener('lostpointercapture', (e) => {
  if (e.pointerId === active) {
    book.cancel()
    active = undefined
    update()
  }
})
canvas.addEventListener('pointerleave', () => {
  game.hover = undefined
})
window.addEventListener('keydown', (e) => {
  if (e.repeat) return
  const key = e.key.toLowerCase()
  if (e.altKey || ((e.ctrlKey || e.metaKey) && key !== 'z')) return
  audio.unlock()
  if (game.ride && game.state !== 'riding' && (key === 'r' || (key === 'z' && (e.ctrlKey || e.metaKey))))
    game.edit()
  if (e.code === 'Space') {
    e.preventDefault()
    start()
  } else if (key === 'r') clear()
  else if ((e.ctrlKey || e.metaKey) && key === 'z') {
    e.preventDefault()
    undo()
  } else if (key === 'escape') {
    if (!game.canDraw) game.edit()
    else {
      release()
      book.cancel()
      book.selected = -1
    }
  } else if ((key === 'delete' || key === 'backspace') && book.selected >= 0) erase()
  update()
})
window.addEventListener('resize', () => scene.resize())
let previous = performance.now()
document.addEventListener('visibilitychange', () => {
  previous = performance.now()
})
function paint(now: number) {
  const alpha = clock.advance(Math.max(0, (now - previous) / 1000), () => game.step())
  previous = now
  update()
  scene.draw(alpha)
  requestAnimationFrame(paint)
}
requestAnimationFrame(paint)
if (import.meta.env.DEV) {
  // Read-only observations for the local Playwright suite. Absent in dist.
  Object.assign(window, {
    __rideQA: () => ({
      state: game.state,
      result: game.result,
      roads: book.roads,
      frame: game.ride?.frame,
      reason: game.ride?.reason,
      bodies: game.ride?.world.getBodyCount() ?? 0,
      joints: game.ride?.world.getJointCount() ?? 0,
      time: game.ride?.elapsed,
      crashTime: game.ride?.crashTime,
      entry: game.entry,
      exit: game.exit,
      sound: audio.enabled,
      intro: game.time,
      grounded: game.ride?.grounded,
      crank: game.ride?.crank,
      head: game.ride?.posture.head,
      contact: game.ride?.contactPoint,
      landedAt: game.landedAt,
      stunt: game.ride?.stunt?.text,
    }),
  })
}
