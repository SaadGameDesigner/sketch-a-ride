import type { Game } from '../core/game'
import { rules } from '../core/economy'
import { ink, paper } from '../core/config'
import type { Point } from '../core/math'
import { line, type Pen } from './pen'
import medal from './pencil-coin.svg'

const icon = new Image()
icon.src = medal
export function paintCoin(c: Pen, g: Game, p: Point, wallet: () => Point) {
  const ride = g.ride
  const lost = ride?.status === 'crashing' || ride?.status === 'crashed' || ride?.status === 'missed'
  const age = ride && ride.pickedAt !== undefined && !lost ? ride.elapsed - ride.pickedAt + (ride.status === 'victory' ? g.time - g.wonAt : 0) : undefined
  if ((g.coinBanked && !ride?.pickedAt) || (age !== undefined && age >= 0.65)) return
  c.save()
  c.translate(p.x, p.y)
  // The card takes over the reminder. Keep the peeking rider clear of unclaimed coins.
  if (ride?.status === 'victory' && age === undefined)
    c.globalAlpha *= Math.min(1, (1 - g.exit) * 4)
  const pulse = Math.sin(4 * g.time)
  c.shadowColor = '#ffbe3277'
  c.shadowBlur = age === undefined ? 5 + 2 * pulse : 16
  if (age === undefined) {
    for (const dir of [-1, 1])
      for (const k of [-1, 0, 1]) {
        const a = k ? 22 : 24
        line(c, [dir * a, k * 7, dir * (a + 7 + pulse * 1.6), k * 10], 2.2, '#f6aa16')
      }
    c.drawImage(icon, -17, -17, 34, 34)
  } else {
    c.globalAlpha = Math.min(1, (0.65 - age) * 4)
    for (let i = 0; i < 9; i++) {
      const a = (i * 2 * Math.PI) / 9,
        d = 17 + age * 55
      line(
        c,
        [Math.cos(a) * d, Math.sin(a) * d, Math.cos(a) * (d + 6), Math.sin(a) * (d + 6)],
        2.8,
        '#ffb826',
      )
    }
    const target = wallet()
    const u = g.reducedMotion ? 0 : Math.min(1, age / 0.61) ** 2
    c.translate((target.x-p.x)*u, (target.y-p.y)*u - 25 - 60*Math.sin(u*Math.PI))
    c.drawImage(icon, -31, -10, 20, 20)
    c.font = 'italic 700 22px "Barlow Condensed"'
    c.textAlign = 'left'
    c.textBaseline = 'middle'
    const text = '+' + rules.rewards.pickupOnSuccessfulFinish + (ride?.status === 'riding' ? ' pending' : '')
    c.strokeStyle = paper
    c.lineWidth = 4
    c.strokeText(text, -7, 0)
    c.fillStyle = ink
    c.fillText(text, -7, 0)
  }
  c.restore()
}
