import './style.css'
import './platform/mobile.css'
import { connectCrazyGames } from './platform/crazygames'
import { shop } from './shop'
import { mainMenu } from './menu'
import { saveKey, type Store } from './core/economy'
import { finishUI } from './finish'
import { guide } from './guide'
import { loadEnvironment } from './art/landscape'
import { tuning } from './core/config'
import { Clock } from './core/time'
import { Scene } from './art/scene'
import { Sound } from './audio/sound'
import { catalog } from './levels/catalog'
import type { Level } from './levels/level'
import { LevelManager } from './levels/manager'
import { clamp, type Point } from './core/math'

let preview: Level | undefined
let sandbox: Store | undefined
let endingReview = false
if (import.meta.env.DEV) {
  const requested = new URLSearchParams(location.search).get('preview')
  if (requested !== null) {
    const { previewLevel, reviewProfile } = await import('./levels/preview')
    if (requested === 'tutorial' || requested === 'ending') {
      endingReview = requested === 'ending'
      sandbox = reviewProfile(endingReview)
    } else preview = await previewLevel(requested)
  }
}
const isolated = !!preview || !!sandbox
const audio = new Sound(!isolated, true)
const platform = import.meta.env.PROD && import.meta.env.MODE === 'production' && !isolated
  ? connectCrazyGames((muted) => audio.setPlatformMuted(muted))
  : undefined
const levels = new LevelManager(catalog, audio, preview, sandbox)
let game = levels.game
let book = game.book
const clock = new Clock()
const canvas = document.querySelector('canvas')!
const scene = new Scene(canvas, game)
const store = shop(levels,scene,audio)
const finish = finishUI(levels)
const tips = guide(levels, audio, isolated, !!sandbox && !endingReview)
const page = document.getElementById('turn-page')!
const layout = document.getElementById('layout')!
let turn: { start: number; swapped: boolean } | undefined
const menu = mainMenu(levels, audio, () => store.open('colors'), () => {
  if(game.entry === 0) entrance()
  previous = performance.now()
  last = ''
  update()
}, tips.first || endingReview)
const paused = () => menu.visible || picker.open || store.modal.open || !!turn || finish.ending
function entrance() {
  audio.play('portal.blue')
  if (game.speech) audio.play('voice.hmm')
}
store.modal.addEventListener('close', () => {
  if (menu.visible) menu.sync()
  update()
})
const button = (id: string) => document.getElementById(id) as HTMLButtonElement
const numberLabel = document.getElementById('level-number')!
const picker = document.querySelector<HTMLDialogElement>('#level-picker')!
const choices = document.getElementById('level-list')!
const tools = document.querySelector<HTMLElement>('.tools')!
const controls = document.getElementById('controls')!
const resultNote = document.getElementById('result')!
const resultTitle = document.getElementById('result-title')!
const resultLine = document.getElementById('result-line')!

let active: number | undefined
let last = ''
let playingReported = false
function update() {
  const { state, result } = game
  // The first lesson and portal entrance are already drawable. Ride continues the same session.
  const playing = !paused() && (game.canDraw || state === 'riding')
  const key = [state, result, playing, audio.enabled, book.selected, book.roads.length, book.canUndo].join('/')
  if (last === key) return
  last = key
  if (platform && playing !== playingReported) {
    platform.setPlaying(playing)
    playingReported = playing
  }
  store.sync()
  const idle = game.canDraw
  numberLabel.textContent = 'Level ' + levels.current.number
  numberLabel.hidden = !!result || (import.meta.env.DEV && !!levels.current.templatePreview)
  controls.hidden = state === 'victory'
  if (result === 'win' && !finish.ending) finish.show()
  const showNote = result === 'loss' && controls.dataset.result !== result
  resultNote.hidden = result !== 'loss'
  if (result === 'loss') {
    controls.dataset.result = result
    controls.setAttribute('role', 'dialog')
    controls.setAttribute('aria-labelledby', 'result-title')
    controls.setAttribute('aria-describedby', 'result-line')
    resultTitle.textContent = 'You Lose!'
    if (state === 'missed') {
      resultTitle.textContent = 'Almost!'
      resultLine.textContent = game.speech
    } else if (showNote && result === 'loss') {
      resultLine.textContent = game.lossLine
    }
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
  audio.texture('pencil.draw', 0)
  const id = active
  active = undefined
  if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
}
function changeLevel(id?: string) {
  if (!(id ? levels.load(id) : levels.advance())) return
  finish.hide()
  tips.skip()
  audio.reset()
  release()
  if (picker.open) picker.close()
  game = levels.game
  book = game.book
  scene.setGame(game)
  tips.enter(game)
  clock.remainder = 0
  previous = performance.now()
  last = ''
  if (import.meta.env.DEV && levels.preview) {
    const url = new URL(location.href)
    url.searchParams.set('preview', String(levels.current.number))
    history.replaceState(null, '', url)
  }
  if (!turn) entrance()
  update()
}
function nextLevel() {
  if (turn || game.result !== 'win' || finish.ending || levels.preview) return
  finish.settle()
  if (!levels.next) return finish.finale()
  if (game.reducedMotion) return changeLevel()
  const blend = levels.current.environment !== levels.next.environment
  page.classList.toggle('blend', blend)
  if (blend) {
    void loadEnvironment(levels.next.environment).catch(() => {})
    const old = document.createElement('canvas')
    old.width = canvas.width
    old.height = canvas.height
    old.getContext('2d')!.drawImage(canvas, 0, 0)
    page.replaceChildren(old)
  }
  layout.inert = true
  page.style.setProperty('--sweep', '-100%')
  page.hidden = false
  turn = { start: performance.now(), swapped: false }
}
function sweep(now: number) {
  if (!turn) return
  const u = clamp((now - turn.start) / 480, 0, 1)
  page.style.setProperty('--sweep', (2 * u - 1) * 100 + '%')
  if (u >= 0.5 && !turn.swapped) {
    turn.swapped = true
    changeLevel()
  }
  if (turn.swapped) scene.draw(0)
  if (page.firstElementChild) (page.firstElementChild as HTMLElement).style.opacity = String(Math.min(1, 2 - 2 * u))
  if (u >= 1) {
    turn = undefined
    page.hidden = true
    page.replaceChildren()
    layout.inert = false
    entrance()
    previous = now
  }
}
function showLevels(missing = false) {
  finish.settle()
  audio.reset()
  release()
  book.cancel()
  game.hover = undefined
  document.getElementById('picker-title')!.textContent = missing ? 'Missing coins' : 'Levels'
  const tiles = levels.levels.filter(({id}) =>
    !missing || (levels.progress.done(id) && !levels.progress.collected(id))
  ).map(({ id, number, inkLimit }) => {
    const tile = document.createElement('button')
    const done = levels.progress.done(id)
    const current = id === levels.current.id
    tile.disabled = !levels.preview && !levels.progress.unlocked(id)
    tile.dataset.level = id
    tile.textContent = String(number)
    const collected=levels.progress.collected(id)
    if(!tile.disabled)tile.dataset.coin=collected?'filled':'hollow'
    const ink = inkLimit ? ', limited ink' : ', unlimited ink'
    if (!tile.disabled && inkLimit) tile.dataset.limited = ''
    const description = tile.disabled ? ', locked' :
      (done ? ', completed' : '') + (collected ? ', coin collected' : ', coin available') + ink
    tile.setAttribute('aria-label', (current ? 'Restart level ' : 'Level ') + number + description)
    if (current) {
      tile.setAttribute('aria-current', 'true')
      tile.title = 'Restart level ' + number
    }
    if (tile.disabled || done) {
      const icon = tile.disabled
        ? '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'
        : '<path d="M4 12l5 5L20 6"/>'
      tile.insertAdjacentHTML(
        'beforeend',
        '<svg viewBox="0 0 24 24" aria-hidden="true">' + icon + '</svg>',
      )
    }
    return tile
  })
  document.querySelector('#collection b')!.textContent=levels.progress.count+' / '+levels.levels.length
  choices.replaceChildren(...tiles)
  document.getElementById('ink-key')!.hidden = !choices.querySelector('[data-limited]')
  picker.showModal()
  if (missing) choices.querySelector('button')?.focus()
  else choices.querySelector<HTMLElement>('[aria-current]')?.scrollIntoView({ block: 'nearest' })
}
choices.addEventListener('click', (event) => {
  const tile = (event.target as Element).closest('button')
  if (tile?.dataset.level && !tile.disabled) changeLevel(tile.dataset.level)
})
picker.addEventListener('close', () => {
  previous = performance.now()
  update()
})
function start() {
  if (paused() || game.state === 'riding' || game.state === 'entering' ||
      (game.state === 'victory' && !game.result)) return
  finish.hide()
  tips.skip()
  release()
  if (game.ride) audio.reset()
  game.start()
  update()
}
function clear() {
  if (!game.canDraw) return
  release()
  book.cancel()
  if (book.roads.length) {
    game.cleared()
    audio.play('pencil.clear')
  }
  book.clear()
}
function undo() {
  if (!game.canDraw) return
  release()
  book.cancel()
  if (book.canUndo) audio.play('pencil.undo')
  book.undo()
}
function erase() {
  if (book.selected >= 0) audio.play('pencil.erase')
  book.erase()
}
function edit() {
  finish.hide()
  audio.reset()
  game.edit()
}
function placeTools(q: Point) {
  tools.style.left = clamp(q.x, 100, 1180) + 'px'
  tools.style.top = clamp(q.y - 25, 119, 595) + 'px'
}
function bind(id: string, fn: () => void) {
  const control = button(id)
  function invoke() {
    if (turn || active !== undefined || control.hidden || control.disabled) return
    audio.unlock()
    finish.settle()
    fn()
    if (!['ride', 'erase', 'undo', 'clear', 'next'].includes(id)) audio.play('ui.press')
    update()
  }
  control.addEventListener('click', invoke)
  if (id !== 'ride' && id !== 'more-ink' && id !== 'wallet') return

  // Chromium can suppress the compatibility click after a rapid pencil drag.
  // Handle a completed single-finger tap and suppress its synthetic mouse click.
  let tap: Touch | undefined
  control.addEventListener('touchstart', (event) => {
    tap = event.touches.length === 1 ? event.changedTouches[0] : undefined
  }, { passive: true })
  control.addEventListener('touchcancel', () => { tap = undefined })
  control.addEventListener('touchend', (event) => {
    const from = tap
    tap = undefined
    const to = event.changedTouches[0]
    if (control.disabled || !from || !to || to.identifier !== from.identifier || event.touches.length) return
    if (!event.cancelable) return // Leave native activation in charge.
    event.preventDefault()
    if (Math.hypot(to.clientX - from.clientX, to.clientY - from.clientY) > 12) return
    const box = control.getBoundingClientRect()
    const inside = to.clientX >= box.left && to.clientX <= box.right &&
      to.clientY >= box.top && to.clientY <= box.bottom
    // Transparent touch padding counts as part of the button.
    if (inside || document.elementFromPoint(to.clientX, to.clientY) === control) invoke()
  }, { passive: false })
}
bind('wallet',()=>store.open('colors'))
bind('more-ink',()=>store.open('ink'))
bind('ride', start)
bind('replay', start)
bind('next', nextLevel)
bind('end-home', home)
bind('end-levels', () => showLevels())
bind('missing-coins', () => showLevels(true))
function home() {
  if (finish.ending) changeLevel(game.level.id)
  tips.skip()
  audio.reset()
  if (active !== undefined) {
    release()
    book.cancel()
  }
  if (picker.open) picker.close()
  game.hover = undefined
  game.clearReactions()
  menu.show()
}
bind('home-logo', home)
bind('picker-home', home)
bind('levels', showLevels)
bind('close-levels', () => picker.close())
bind('stop', edit)
bind('edit', edit)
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
  if (paused() || e.target!==canvas || e.button !== 2) return
  e.preventDefault()
  audio.unlock()
  start()
})
let lastStrokeTime = 0
canvas.addEventListener('pointerdown', (e) => {
  if (paused() || !e.isPrimary || active !== undefined) return
  audio.unlock()
  if (e.pointerType === 'pen' && e.button === 2) {
    e.preventDefault()
    start()
    return
  }
  if (e.button !== 0 || !game.canDraw) return
  active = e.pointerId
  canvas.setPointerCapture(active)
  game.hover = scene.pointer(e)
  lastStrokeTime = e.timeStamp
  tips.begin()
  game.begin(game.hover, !e.shiftKey, e.pointerType === 'touch' ? 23 : tuning.snap)
  if (!store.dry && book.nearby(game.hover) && !e.shiftKey) audio.play('pencil.pin')
  update()
})
canvas.addEventListener('pointermove', (e) => {
  if (!e.isPrimary || paused()) return
  if (active === e.pointerId && e.button === 2 && e.buttons & 2) {
    start()
    return
  }
  if (!game.canDraw) return
  if (active !== undefined && active !== e.pointerId) return
  const from = game.hover
  game.hover = scene.pointer(e)
  if (active === e.pointerId) {
    const samples = e.getCoalescedEvents?.()
    for (const event of samples?.length ? samples : [e])
      if (book.move(scene.pointer(event)) && !store.dry) audio.play('pencil.pin')
    if (from && !store.dry) {
      const travel = Math.hypot(game.hover.x-from.x, game.hover.y-from.y)
      audio.texture('pencil.draw', travel * 1000 / Math.max(4, e.timeStamp-lastStrokeTime))
    }
    lastStrokeTime = e.timeStamp
  }
})
canvas.addEventListener('pointerup', (e) => {
  if (e.pointerId !== active) return
  const q = scene.pointer(e)
  book.finish(q)
  tips.finish()
  release()
  if (e.pointerType === 'touch') game.hover = undefined
  if (book.selected >= 0) placeTools(q)
  else if (!store.dry && book.nearby(q) && !e.shiftKey) audio.play('pencil.pin')
  update()
})
function cancelStroke(e?: PointerEvent) {
  if (active === undefined || (e && e.pointerId !== active)) return
  release()
  book.cancel()
  game.hover = undefined
  update()
}
canvas.addEventListener('lostpointercapture', cancelStroke)
canvas.addEventListener('pointercancel', cancelStroke)
canvas.addEventListener('pointerleave', (event) => {
  if (event.isPrimary && active === undefined) game.hover = undefined
})
// Ignore a second finger on the HUD without suppressing scrolling inside the picker.
document.addEventListener('touchstart', (event) => {
  if (active !== undefined && event.touches.length > 1 && event.cancelable) event.preventDefault()
}, { capture: true, passive: false })
// Safari may allow resuming interrupted Web Audio only on the end of a trusted tap.
document.addEventListener('touchend', (event) => {
  if (event.isTrusted && !event.touches.length) audio.unlock()
}, { capture: true, passive: true })
window.addEventListener('keydown', (e) => {
  if (e.repeat) return
  if (menu.visible && !document.querySelector('dialog[open]') && !(e.target instanceof HTMLButtonElement) &&
      (e.key === 'Enter' || e.code === 'Space')) {
    e.preventDefault()
    menu.play.click()
    return
  }
  if (paused()) return
  if (game.result === 'win' && e.code !== 'Space' && e.key !== 'Escape') return
  if(e.code==='Space' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible'))return
  const key = e.key.toLowerCase()
  if (e.altKey || ((e.ctrlKey || e.metaKey) && key !== 'z')) return
  audio.unlock()
  if (game.ride && game.state !== 'riding' && (key === 'r' || (key === 'z' && (e.ctrlKey || e.metaKey))))
    edit()
  if (e.code === 'Space') {
    e.preventDefault()
    start()
  } else if (key === 'r') clear()
  else if ((e.ctrlKey || e.metaKey) && key === 'z') {
    e.preventDefault()
    undo()
  } else if (key === 'escape') {
    if (!game.canDraw) edit()
    else {
      release()
      book.cancel()
      book.selected = -1
    }
  } else if ((key === 'delete' || key === 'backspace') && book.selected >= 0) erase()
  update()
})
window.addEventListener('storage', event=>{
  if(isolated||event.key!==saveKey||!levels.progress.refresh())return
  if(store.modal.open)store.modal.close()
  if(game.canDraw){
    game.coinBanked=levels.progress.collected(game.level.id)
    book.expire(levels.progress.capacity(game.level))
  }
  store.sync()
  menu.sync()
})
function resize() {
  if (!scene.resize()) return
  cancelStroke()
  if (paused() && !menu.visible) scene.draw(0)
}
const viewport = new ResizeObserver(resize)
viewport.observe(canvas)
viewport.observe(scene.safeArea)
window.addEventListener('resize', resize)
window.visualViewport?.addEventListener('resize', resize)
window.addEventListener('orientationchange', () => requestAnimationFrame(resize))
// A notch can switch sides without changing the available width.
const insets = new MutationObserver(resize)
insets.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] })
window.addEventListener('blur', () => cancelStroke())
window.addEventListener('pagehide', (event) => {
  cancelStroke()
  if (!event.persisted) {
    platform?.dispose()
    viewport.disconnect()
    insets.disconnect()
  }
})
let previous = performance.now()
document.addEventListener('visibilitychange', () => {
  if (document.hidden) cancelStroke()
  previous = performance.now()
})
function paint(now: number) {
  if (turn) {
    sweep(now)
    previous = now
    if (turn) {
      requestAnimationFrame(paint)
      return
    }
  }
  store.paint(now)
  if (paused()) {
    audio.follow(undefined, store.modal.open ? 'shop' : menu.visible ? 'menu' : 'drawing')
    if (menu.visible && !store.modal.open) menu.draw(now)
    previous = now
    requestAnimationFrame(paint)
    return
  }
  const alpha = clock.advance(Math.max(0, (now - previous) / 1000), () => levels.step())
  audio.follow(game.ride, game.state === 'crashing' ? 'crash' :
    game.state === 'entering' ? 'retry' : game.state === 'victory' && !game.result ? 'victory' : 'drawing')
  previous = now
  update()
  if(book.drawing)store.updateMeter()
  tips.paint(game, store.dry)
  scene.draw(alpha)
  finish.paint()
  requestAnimationFrame(paint)
}
update()
if (endingReview) finish.finale()
requestAnimationFrame(paint)
if (import.meta.env.DEV) {
  // Read-only observations for the local Playwright suite. Absent in dist.
  Object.assign(window, {
    __rideQA: () => ({
      level: levels.current.id,
      environment: scene.environmentReady ? levels.current.environment : undefined,
      markers: levels.current.markers,
      preview: levels.preview,
      canUndo: book.canUndo,
      state: game.state,
      result: game.result,
      roads: book.roads,
      frame: game.ride?.frame,
      reason: game.ride?.reason,
      gaze: game.reactions.gaze,
      face: game.reactions.face,
      gesture: game.reactions.gesture,
      reaction: game.reactions.kind,
      looseWheel: !!game.reactions.loose,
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
