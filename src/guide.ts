import { localStore, saveKey, rules, type Store } from './core/economy'
import type { Game } from './core/game'
import type { LevelManager } from './levels/manager'
import type { Level } from './levels/level'
import type { Sound } from './audio/sound'
import './guide.css'

const notes = {
  draw: ['Drawing', 'Drag to draw a road. Try any sketch with Ride.'],
  coin: [
    'Pencil coins',
    'Pick up the coin and finish for +' + rules.rewards.pickupOnSuccessfulFinish + '. It’s optional!',
  ],
  island: ['Floating bricks', 'Ride on floating bricks or draw underneath.'],
  curve: ['Curves', 'Follow the curve at a pin for a smoother ride.'],
  brick: ['Gold dots', 'Touch the top of each marked brick with a tire.'],
  portal: ['Violet portals', 'Connect the pad, ride on it and pass through the ring.'],
  ordered: ['Numbered portals', 'Ride through the violet rings in number order.'],
  ink: ['Limited ink', 'Erase and redraw for free. Extra ink is optional.'],
  empty: ['Out of ink', 'Try Ride now or undo a line to get ink back.'],
  jump: ['Jump', 'Go airborne and land steadily on the JUMP brick.'],
  flip: [
    'Safe flips',
    'Land a full flip and finish for +' +
      rules.rewards.firstSafeFlipOnSuccessfulFinish +
      ' once per level.',
  ],
}
type Hint = keyof typeof notes
const key = 'sketch-a-ride:guide'
const get = (id: string) => document.getElementById(id)!

function drawingLesson(level: Level) {
  const [a, b] = level.markers
  const pin = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s} 1)">
    <g class="pin-rays" stroke="#ffac12" stroke-width="2.8"><path d="M11 0h10M9-8l7-5M9 8l7 5M2-12l1-5"/></g></g>`
  return `<svg viewBox="0 0 1280 720" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    ${pin(a.x, a.y, 1)}${pin(b.x, b.y, -1)}
    <g transform="translate(${a.x} ${a.y})">
      <path d="M-44-124Q-41-113-49-98L-20-124C92-126 179-115 175-164Q173-193 109-189C15-190-91-191-94-146Q-95-120-44-124Z" fill="#fff9ee" stroke-width="2.5"/>
      <text x="41" y="-146" transform="rotate(-2 41 -146)">Can you draw me a road?</text>
      <path d="M17 0 Q66 3 118-9" pathLength="100" stroke-dasharray=".5 9.5" stroke-width="4" class="example-dots"/>
      <g class="moving-pencil"><use href="#cover-pencil" transform="rotate(-46) scale(.44)" stroke-width="4.5"/></g>
      <path d="M105 44Q130 36 128 2L122 12M128 2L134 10" stroke-width="2.6"/>
      <text x="97" y="68" transform="rotate(-3 97 68)">Drag to draw a road</text>
    </g></svg>`
}

// A separate versioned preference never rewrites the wallet or campaign save.
export function guide(levels: LevelManager, audio: Sound, isolated: boolean, lesson: boolean) {
  const store: Store | undefined = isolated ? undefined : localStore()
  const seen = new Set<Hint>()
  let first = lesson
  if (!isolated) {
    try {
      const raw = store?.getItem(key)
      first =
        !raw &&
        ![saveKey, 'sketch-a-ride:mute', 'sketch-a-ride:mix', 'sketch-a-ride:music'].some(
          (name) => store?.getItem(name) != null,
        )
      const data = JSON.parse(raw ?? 'null')
      if (data?.version === 1 && Array.isArray(data.seen))
        for (const name of data.seen) if (Object.hasOwn(notes, name)) seen.add(name)
    } catch {
      first = false
    }
  }
  function remember(name?: Hint) {
    if (name) seen.add(name)
    try {
      store?.setItem(key, JSON.stringify({ version: 1, visited: true, seen: [...seen] }))
    } catch {
      /* Session only. */
    }
  }
  if (first) remember()
  const demo = get('guidance'),
    tip = get('tip'),
    ride = get('ride')
  const help = get('tips-book') as HTMLDialogElement
  const settings = get('settings') as HTMLDialogElement
  let teaching = first,
    firstStroke = false,
    promptUntil = 0,
    queued: Hint[] = []
  let current: Hint | undefined,
    expires = 0,
    gap = 0,
    lastFailure = 0
  let flipPending = false,
    tight = false
  const enabled = !isolated || lesson
  function dismiss() {
    if (current) remember(current)
    current = undefined
    tip.hidden = true
  }
  function skip() {
    demo.hidden = true
    if (teaching) remember('draw')
    teaching = firstStroke = false
    promptUntil = 0
    ride.classList.remove('try-it')
    dismiss()
  }
  get('skip-tutorial').onclick = () => {
    audio.unlock()
    audio.play('ui.press')
    skip()
  }
  tip.onclick = () => {
    audio.unlock()
    audio.play('ui.press')
    dismiss()
  }
  get('view-tips').onclick = () => {
    audio.play('ui.press')
    get('tips-list').innerHTML = Object.values(notes)
      .map(([topic, text]) => `<p><b>${topic}</b> ${text}</p>`)
      .join('')
    help.showModal()
    get('tips-list').scrollTop = 0
  }
  get('tips-close').onclick = () => {
    audio.play('ui.press')
    help.close()
  }
  help.onclose = () => {
    if (settings.open) get('view-tips').focus()
  }

  function enter(game: Game) {
    dismiss()
    ride.classList.remove('try-it')
    lastFailure = 0
    gap = 0
    promptUntil = 0
    firstStroke = false
    const { level } = game
    if (level.number === 1) game.speech = ''
    if (teaching && level.number === 1) get('example').innerHTML = drawingLesson(level)
    else teaching = false
    demo.hidden = true
    queued = []
    if (!enabled) return
    const o = level.objectives
    if (o?.ordered && o.checkpoints?.length) queued.push('ordered')
    if (o?.checkpoints?.length) queued.push('portal')
    if (o?.requiredBricks?.length) queued.push('brick')
    if (o?.jumpTargets?.length) queued.push('jump')
    if (level.inkLimit) queued.push('ink')
    if (level.meshes.length) queued.push('curve')
    if (level.platforms.some((b) => !b.ledge && b.optional)) queued.push('island')
    if (level.coin && level.number > 1 && !game.coinBanked) queued.push('coin')
  }
  function begin() {
    const wasTeaching = teaching || firstStroke
    skip()
    firstStroke = wasTeaching
    queued = []
  }

  function finish() {
    const game = levels.game
    if (!firstStroke || !game.book.roads.length) return
    firstStroke = false
    game.speech = 'Let’s try it!'
    game.speechUntil = promptUntil = game.time + 2.4
    ride.classList.add('try-it')
  }
  function paint(game: Game, dry: boolean) {
    if (!enabled) return
    const t = game.time
    if (teaching) demo.hidden = game.entry < 1 || !game.canDraw
    if (promptUntil && (t >= promptUntil || game.ride)) {
      ride.classList.remove('try-it')
      promptUntil = 0
    }
    if (game.ride?.safeFlip && !seen.has('flip')) flipPending = true
    if (game.ride?.reason) tight = game.ride.cause === 'helmet' || game.ride.cause === 'wheel'
    if (!game.canDraw || game.book.drawing || game.entry < 1 || teaching || promptUntil) return
    if (first && game.level.number === 1 && lastFailure !== game.failures) {
      lastFailure = game.failures
      if (lastFailure % 3 === 1) {
        game.speech = tight ? 'I need more space!' : 'Maybe a little more road?'
        game.speechUntil = t + 2.5
      }
    }
    if (current && (t > expires || (current === 'empty' && !dry))) dismiss()
    if (current || (game.speech && game.speechUntil > t) || t < gap) return
    let next: Hint | undefined
    if (dry && !seen.has('empty')) next = 'empty'
    else if ((flipPending || levels.progress.flipCount) && !seen.has('flip')) next = 'flip'
    else if (!game.book.roads.length) next = queued.find((name) => !seen.has(name))
    if (!next) return
    current = next
    tip.textContent = notes[next][1]
    tip.hidden = false
    expires = t + 5.2
    gap = expires + 1.2
  }
  enter(levels.game)
  return { first, begin, finish, enter, paint, skip }
}
