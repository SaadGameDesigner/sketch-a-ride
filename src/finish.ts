import type { LevelManager } from './levels/manager'
import type { Ride } from './physics/ride'
import { cheer, farewell, star } from './art/celebration'
import { parkedBike } from './art/cyclist'
import { clamp } from './core/math'
import { rules } from './core/economy'
import './finish.css'

const get = (id: string) => document.getElementById(id)!
const medal = '<i aria-hidden="true" class="medal"></i>'
const flag = `<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
<g transform="translate(13 3) rotate(15)"><path d="M0 0V35" stroke-width="3"/><circle r="2" fill="#fff9ed"/>
<path d="M1 3Q7 1 13 3T26 3V22Q20 24 13 22T1 22Z"/>
<path fill="currentColor" stroke="none" d="M1 3H7V9H1ZM13 3H20V10H13ZM7 9H13V16H7ZM20 10H26V16H20ZM1 16H7V22H1ZM13 16H20V23H13Z"/></g></svg>`
const turn = `<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.5"><path d="M5 20a15 15 0 1 1 4 10" /><path d="M6 35L4 25L14 27L9 29Z" fill="currentColor" stroke-width="1.5"/></svg>`
const divider = `<svg class="divider" preserveAspectRatio="none" viewBox="0 0 360 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round">
<path d="M2 8L18 3H354Q358 3 358 7V10Q358 13 354 13H18Z" fill="#ffca31"/><path d="M18 5.5H339" stroke="#fff0a4"/><path d="M18 10H339" stroke="#e59214"/>
<path d="M2 8L18 3Q16 5 18 7L17 9L18 13Z" fill="#ffeac1"/><path d="M2 8L8 6V10Z" fill="currentColor"/>
<path d="M344 3H355Q358 3 358 7V10Q358 13 355 13H344Z" fill="#ff7568"/><path d="M336 3H347V13H336Z" fill="#c6d2e2"/><path d="M339 4V12M344 4V12" stroke-width=".8"/></svg>`
function row(icon: string, name: string, value: string) {
  return `<div class="prize">${icon}<span>${name}</span><strong>${value}</strong></div>`
}
function title(id: string, text: string) {
  return `<h2 id="${id}">${text}</h2><svg viewBox="0 0 201 18" class="red-line" aria-hidden="true"><path d="M4 14Q92 -1 197 6" fill="none" stroke="#ef3f34" stroke-linecap="round" stroke-width="5"/></svg>`
}
const playIcon =
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 3v18l16-9Z" fill="currentColor" stroke="none"/></svg>'

export function finishUI(levels: LevelManager) {
  const win = get('victory'),
    ending = get('ending'),
    layout = get('layout')
  const wallet = get('wallet').querySelector('b')!
  const progress = levels.progress
  let current: Ride | undefined
  let counting = false
  const complete = () => progress.completedCount === levels.levels.length
  function settle() {
    if (counting) {
      wallet.textContent = String(progress.wallet)
      get('reward-amount').textContent = '+' + levels.earned.total
      counting = false
    }
  }
  function hide() {
    settle()
    win.hidden = ending.hidden = true
    layout.classList.remove('winning', 'finished')
    current = undefined
  }
  function show() {
    const { game, earned, current: level } = levels
    if (current === game.ride) return
    current = game.ride
    const final = !levels.preview && level.number === levels.levels.length && complete()
    const available = level.coin && !game.coinBanked && !levels.preview
    const text = levels.preview
      ? 'What a ride!'
      : !earned.total
        ? 'Another great ride!'
        : level.number === 1 && earned.clear
          ? 'We did it!'
          : earned.flip
            ? 'We nailed it!'
            : game.failures >= 3
              ? 'We never gave up!'
              : 'We’re a great team!'
    const pose = earned.flip
      ? 'proud'
      : earned.coin
        ? 'thumb'
        : game.failures >= 3
          ? 'wipe'
          : level.difficulty >= 4
            ? 'relief'
            : 'wave'
    get('receipt').innerHTML = `${cheer(pose)}
      ${title('victory-title', 'Level ' + level.number + ' Complete!')}
      <p class="quip">${text}</p>
      <div class="prizes">
      ${earned.clear ? row(flag, 'First clear', '+' + earned.clear) : ''}
      ${earned.coin ? row(medal, 'Coin collected', '+' + earned.coin) : ''}
      ${earned.flip ? row(turn, 'Safe flip', '+' + earned.flip) : ''}
      </div>
      ${earned.total ? divider + '<div class="prize total"><span>Total earned</span>' + medal + '<strong id="reward-amount">+' + earned.total + '</strong></div>' : ''}
      ${available ? '<p class="remind">Coin still available · +' + rules.rewards.pickupOnSuccessfulFinish + '</p>' : ''}
      ${progress.unsaved ? '<p class="remind">Saved for this session only</p>' : ''}`
    const next = get('next')
    next.hidden = !levels.next && !final
    next.innerHTML = playIcon + '<span>' + (final ? 'See Results' : 'Next Level') + '</span>'
    counting = !!earned.total && !game.reducedMotion
    win.hidden = false
    layout.classList.add('winning')
    const heading = get('victory-title')
    heading.style.width = 'max-content'
    heading.style.marginInline = 'auto'
    const stretch = Math.min(1.32, 380 / heading.offsetWidth)
    heading.style.transform = 'scaleX(' + stretch + ') skewX(-4deg) rotate(-1deg)'
    if (!document.querySelector('dialog[open]'))
      (next.hidden ? get('replay') : next).focus({ preventScroll: true })
  }
  function paint() {
    const { game, earned, receiptBalance } = levels
    if (game.ride?.status !== 'victory' || !ending.hidden) return
    if (game.result !== 'win') {
      wallet.textContent = String(receiptBalance - earned.total)
      return
    }
    if (!counting) return
    const u = clamp((game.time - game.wonAt - 1) / 0.56, 0, 1)
    if (u === 1 || game.reducedMotion || progress.wallet !== receiptBalance) return settle()
    const n = Math.round(earned.total * (1 - (1 - u) ** 2))
    wallet.textContent = String(receiptBalance - earned.total + n)
    get('reward-amount').textContent = '+' + n
  }
  function finale() {
    if (!complete() || levels.preview) return
    settle()
    win.hidden = true
    ending.hidden = false
    layout.classList.remove('winning')
    layout.classList.add('finished')
    const count = levels.levels.length
    get('farewell').innerHTML = farewell
    get('summary').innerHTML =
      `<svg class="summary-stars" viewBox="0 0 448 75" aria-hidden="true">${star(25, 35)}${star(7, 54, 0.8)}${star(430, 43)}</svg>
      ${title('ending-title', 'You Did It!')}
      <p class="milestone">${count} Levels Completed</p>
      <div class="prizes">
      ${row(flag, 'Levels completed', progress.completedCount + '/' + count)}
      ${row(medal, 'Coins collected', progress.count + '/' + count)}
      ${row(turn, 'Levels with flips', String(progress.flipCount))}
      </div>${divider}`
    const bike = (get('parked') as HTMLCanvasElement).getContext('2d')!
    bike.scale(2, 2)
    bike.translate(102, 80)
    bike.rotate(0.035)
    bike.scale(1.47, 1.47)
    bike.lineCap = bike.lineJoin = 'round'
    parkedBike(bike, progress.equipped)
    const all = progress.count === count
    get('missing-coins').hidden = all
    get('collected-all').hidden = !all
    get('end-levels').classList.toggle('primary', all)
    get(all ? 'end-levels' : 'missing-coins').focus({ preventScroll: true })
  }
  return {
    show,
    hide,
    paint,
    settle,
    finale,
    get ending() {
      return !ending.hidden
    },
  }
}
