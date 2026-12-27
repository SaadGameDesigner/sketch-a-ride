import { tuning } from './config'

export class Clock {
  remainder = 0
  advance(dt: number, tick: () => void) {
    this.remainder += Math.min(0.1, dt)
    while (this.remainder + 1e-10 >= tuning.step) {
      tick()
      this.remainder -= tuning.step
    }
    return Math.max(0, this.remainder / tuning.step)
  }
}
