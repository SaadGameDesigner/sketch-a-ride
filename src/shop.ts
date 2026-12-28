import type { LevelManager } from './levels/manager'
import { parts, palette, rules, type Part, type Look } from './core/economy'
import { inkUsed } from './drawing/roads'
import { pose, Scarf } from './character/pose'
import { cyclist } from './art/cyclist'
import { tuning } from './core/config'
import type { Scene } from './art/scene'
import type { Sound } from './audio/sound'
import './shop.css'

const find = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!
const buttons = (selector: string) => Array.from(document.querySelectorAll<HTMLButtonElement>(selector))

export function shop(levels: LevelManager, scene: Scene, sound: Sound) {
  const account = levels.progress
  const modal = find<HTMLDialogElement>('#store')
  const meter = find('#ink-meter')
  const gauge = find('#ink-meter .gauge')
  const fill = find('#ink-meter .gauge div')
  const percent = find('#ink-meter b')
  const more = find<HTMLButtonElement>('#more-ink')
  const wallet = find<HTMLButtonElement>('#wallet')
  const amount = find('#wallet b')
  const title = find('#store-title')
  const projection = find('#projection')
  const confirm = find<HTMLButtonElement>('#spend')
  const back = find<HTMLButtonElement>('#shop-back')
  const rows = buttons('#ink-offers button')
  const tabs = buttons('#colors .tabs button')
  const swatches = buttons('#colors .swatches button')
  const canvas = find<HTMLCanvasElement>('#look')
  const pen = canvas.getContext('2d')!
  let mode: 'ink' | 'colors' = 'ink'
  let tier = 25,
    selection = 0,
    price = 0,
    balance = 0
  let part: Part = 'scarf'
  let lastPercent = -1
  let lastBook = levels.game.book
  const scarf = new Scarf()
  for (let i = 0; i < 90; i++) scarf.tick({ x: 180, y: 0 })

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const homeAmount = find('#menu-wallet b')
  const half = tuning.base / 2
  const bike = [0, -half, half].map((x) => ({ x, y: 0, angle: 0 }))
  const ground = new Path2D('M-57 22 Q-8 21.5 55 22 M-48 24h19 M25 24h13 M58 22h3')
  const glints = new Path2D('M-32 -65v8m-4 -4h8M35 -51v6m-3 -3h6')
  let outfit = account.equipped
  let previous: Look | undefined
  let changed = 0
  let lastFrame = 0
  let time = 0
  let deduction: { from: number; to: number; start: number } | undefined

  function selectLook() {
    previous = modal.open && !reduced.matches ? outfit : undefined
    outfit = { ...account.equipped, [part]: selection }
    changed = performance.now()
    lastFrame = 0
    preview(changed)
  }

  function preview(now: number) {
    if (lastFrame && (reduced.matches || now - lastFrame < 30)) return
    const dt = lastFrame ? Math.min(0.06, (now - lastFrame) / 1000) : 0
    lastFrame = now
    time += dt
    for (let i = 0; i < Math.round(dt / tuning.step); i++) scarf.tick({ x: 135, y: 0 })
    const body = pose(0.5, 0, Math.sin(time * 2.45) * 0.85, 0)
    pen.resetTransform()
    pen.clearRect(0, 0, canvas.width, canvas.height)
    pen.translate(320, 419)
    pen.scale(5, 5)
    pen.lineCap = pen.lineJoin = 'round'
    // Two small strokes ground the wheels on the paper.
    pen.strokeStyle = '#17253a'
    pen.lineWidth = 1
    pen.stroke(ground)
    pen.strokeStyle = '#efa321'
    pen.lineWidth = 1.6
    pen.stroke(glints)
    const blend = Math.min(1, Math.max(0, (now - changed) / 150))
    if (previous && blend < 1) {
      cyclist(pen, bike, body, scarf, 0.5, time, 'calm', 0, [], previous)
      pen.globalAlpha = blend
    }
    cyclist(pen, bike, body, scarf, 0.5, time, 'calm', 0, [], outfit)
    pen.globalAlpha = 1
  }

  function celebrate(target: HTMLElement) {
    if (reduced.matches) return
    for (let i = 0; i < 10; i++) {
      const spark = document.createElement('i')
      spark.className = 'shop-spark'
      spark.setAttribute('aria-hidden', 'true')
      target.append(spark)
      const angle = (i * Math.PI) / 5
      const radius = 44 + (i % 3) * 9
      const movement = spark.animate(
        [
          { transform: 'scale(.55)', opacity: 0 },
          { opacity: 1, offset: 0.24 },
          {
            transform: `translate(${Math.cos(angle) * radius}px, ${Math.sin(angle) * radius - 8}px) rotate(90deg)`,
            opacity: 0,
          },
        ],
        { duration: 470, easing: 'ease-out' },
      )
      movement.onfinish = movement.oncancel = () => spark.remove()
    }
  }

  // One existing game clock drives both the preview and the receipt animation.
  function paint(now: number) {
    if (modal.open && mode === 'colors') preview(now)
    if (!deduction) return
    const { from, to, start } = deduction
    const progress = account.wallet === to ? Math.max(0, Math.min(1, (now - start) / 480)) : 1
    const value = String(Math.round(account.wallet + (from - to) * (1 - progress) ** 2))
    amount.textContent = homeAmount.textContent = value
    if (modal.open && mode === 'colors' && !price) projection.querySelector('b')!.textContent = value
    if (progress === 1) deduction = undefined
  }

  function render() {
    const id = levels.current.id
    balance = account.wallet
    let action = ''
    if (mode === 'ink') {
      const current = account.tier(id)
      for (const row of rows) {
        const to = Number(row.dataset.tier)
        const offer = account.quoteInk(id, to)
        row.disabled = offer === undefined
        row.setAttribute('aria-pressed', String(to === tier))
        row.querySelector('b')!.textContent =
          current === 25 && to === 50 ? 'Upgrade to +50%' : '+' + to + '% ink'
        row.querySelector('strong')!.textContent = offer === undefined ? 'Owned' : String(offer)
        row.querySelector<HTMLElement>('.medal')!.hidden = offer === undefined
      }
      price = account.quoteInk(id, tier) ?? 0
      if (!price) action = 'MAX'
    } else {
      tabs.forEach((tab) => tab.setAttribute('aria-pressed', String(tab.dataset.part === part)))
      const group = rules.colors[part]
      swatches.forEach((sw, i) => {
        const name = i ? group.colors[i - 1].name : group.default
        const equipped = account.equipped[part] === i
        const owned = account.owns(part, i)
        const label =
          name + (equipped ? ', equipped' : owned ? ', owned' : ', ' + group.costPerColor + ' coins')
        sw.dataset.state = equipped ? 'equipped' : owned ? 'owned' : 'price'
        sw.querySelector('small')!.textContent = equipped
          ? 'Equipped'
          : owned
            ? 'Owned'
            : String(group.costPerColor)
        sw.title = label
        sw.setAttribute('aria-label', label)
        sw.setAttribute('aria-pressed', String(selection === i))
        sw.style.backgroundColor = palette(part, i)
      })
      selectLook()
      price = account.owns(part, selection) ? 0 : group.costPerColor
      if (!price) action = account.equipped[part] === selection ? 'Equipped' : 'Equip'
    }
    const short = price > balance
    projection.classList.toggle('short', short)
    projection.querySelector('span')!.textContent = short
      ? 'Need ' + (price - balance) + ' more'
      : price
        ? 'Balance after purchase'
        : 'Current balance'
    projection.querySelector('b')!.textContent = short ? '' : String(balance - price)
    confirm.classList.toggle('equipped', action === 'Equipped')
    projection.querySelector<HTMLElement>('.medal')!.hidden = false
    confirm.disabled = short || action === 'Equipped' || action === 'MAX'
    confirm.querySelector('b')!.textContent = action || 'Spend ' + price
    confirm.querySelector<HTMLElement>('.medal')!.hidden = !price
  }

  function open(next: typeof mode) {
    if (modal.open || levels.game.book.drawing) return
    // A ride can be paused behind the home shop. Only ink changes the active drawing.
    if (next === 'ink' && (!levels.current.inkLimit || !levels.game.canDraw)) return
    mode = next
    const ink = mode === 'ink'
    modal.dataset.mode = mode
    title.textContent = ink ? 'Extra Ink' : 'Rider Colors'
    find('#ink-offers').hidden = !ink
    find('#colors').hidden = ink
    tier = account.tier(levels.current.id) === 25 ? 50 : 25
    part = 'scarf'
    selection = account.equipped.scarf
    render()
    modal.showModal()
    ;(ink ? rows.find((row) => !row.disabled) : tabs[0])?.focus({ preventScroll: true })
  }
  for (const row of rows)
    row.onclick = () => {
      tier = Number(row.dataset.tier)
      sound.play('ui.press')
      render()
    }
  tabs.forEach(
    (tab, i) =>
      (tab.onclick = () => {
        part = parts[i]
        selection = account.equipped[part]
        sound.play('ui.press')
        render()
      }),
  )
  swatches.forEach(
    (sw, i) =>
      (sw.onclick = () => {
        selection = i
        sound.play('ui.press')
        render()
      }),
  )
  function dismiss() {
    if (!modal.open || modal.classList.contains('leaving')) return
    modal.classList.add('leaving')
    const exit = modal
      .getAnimations()
      .find((a) => a instanceof CSSAnimation && a.animationName === 'shop-out')
    if (exit)
      exit.finished
        .catch(() => {})
        .then(() => {
          if (modal.classList.contains('leaving')) modal.close()
        })
    else modal.close()
  }
  back.onclick = () => {
    sound.play('ui.press')
    dismiss()
  }
  modal.oncancel = (event) => {
    event.preventDefault()
    dismiss()
  }
  confirm.onclick = () => {
    if (!modal.open || confirm.disabled || modal.classList.contains('leaving')) return
    confirm.disabled = true
    const ok =
      mode === 'ink'
        ? account.buyInk(levels.current.id, tier, price, balance)
        : account.equip(part, selection, price, balance)
    if (!ok) {
      projection.querySelector('span')!.textContent = 'Save unavailable or changed. Reopen to retry.'
      projection.querySelector('b')!.textContent = ''
      projection.querySelector<HTMLElement>('.medal')!.hidden = true
      return
    }
    if (mode === 'ink') levels.game.book.limit = account.capacity(levels.current)
    sound.play(price ? 'wallet.purchase' : 'ui.equip')
    if (price && !reduced.matches) {
      deduction = { from: balance, to: account.wallet, start: performance.now() }
    }
    sync()
    if (mode === 'ink') {
      dismiss()
    } else {
      if (price) celebrate(swatches[selection])
      render()
      paint(performance.now())
    }
  }
  modal.addEventListener('close', () => {
    modal.classList.remove('leaving')
    sync()
    if (!wallet.closest('[inert]')) {
      const trigger = mode === 'ink' && !more.disabled ? more : wallet
      trigger.focus({ preventScroll: true })
    }
  })

  function sync() {
    const { game, current } = levels
    scene.look = account.equipped
    const look = scene.look
    document.documentElement.style.setProperty('--scarf', palette('scarf', look.scarf))
    document.documentElement.style.setProperty('--helmet', palette('helmet', look.helmet))
    amount.textContent = String(account.wallet)
    wallet.setAttribute('aria-label', account.wallet + ' coins. Rider colors')
    wallet.disabled = !game.canDraw || game.book.drawing
    meter.hidden = !current.inkLimit || !!game.result
    const max = account.tier(current.id) === rules.ink.maxBonusPercentOfBase
    more.disabled = max || !game.canDraw || game.book.drawing
    more.textContent = max ? 'MAX' : '+'
    more.setAttribute('aria-label', max ? 'Maximum extra ink' : 'Extra ink')
    more.classList.toggle('max', max)

    updateMeter()
  }
  function updateMeter() {
    const book = levels.game.book
    if (book !== lastBook) {
      lastBook = book
      lastPercent = -1
    }
    if (meter.hidden) return
    const left = Math.max(0, book.remaining - (book.drawing ? inkUsed([book.preview]) : 0))
    const value = left <= 0.001 ? 0 : Math.ceil((100 * left) / book.limit)
    if (value === lastPercent) return
    if (value === 0) {
      sound.texture('pencil.draw', 0)
      if (lastPercent > 0) sound.play('ink.empty')
    } else if (
      lastPercent > rules.ink.warningRemainingPercent &&
      value <= rules.ink.warningRemainingPercent
    ) {
      sound.play('ink.low')
    }
    lastPercent = value
    meter.classList.toggle('low', value <= rules.ink.warningRemainingPercent)
    meter.classList.toggle('empty', value === 0)
    gauge.setAttribute('aria-valuenow', String(value))
    fill.style.width = value + '%'
    percent.textContent = value + '%'
  }
  return {
    modal,
    open,
    sync,
    updateMeter,
    paint,
    get dry() {
      return !meter.hidden && lastPercent === 0
    },
  }
}
