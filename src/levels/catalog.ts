import bridge from './level-001.json'
import crossing from './level-003.json'
import { loadLevel, type Level } from './level'

// Explicit imports are the production allowlist. Drafts have no import here.
export const migrated = loadLevel(crossing)

export function campaign(entries: Level[]) {
  const ids = new Set<string>()
  const numbers = new Set<number>()
  for (const { id, number } of entries) {
    if (ids.has(id) || numbers.has(number)) throw new Error('Duplicate level ID or number: ' + id)
    ids.add(id)
    numbers.add(number)
  }
  const ordered = [...entries].sort((a, b) => a.number - b.number)
  const gap = ordered.findIndex((level, i) => level.number !== i + 1)
  return gap < 0 ? ordered : ordered.slice(0, gap)
}

// Level 1 passed design review and a real ride. Level 3 waits for Level 2.
export const catalog = campaign([loadLevel(bridge), migrated])
