import { loadLevel, type Level } from './level'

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

// Only numbered, published configurations live at this depth. Template
// studies, authoring tools and private inputs are outside this allowlist.
const files = import.meta.glob('./level-???.json', { eager: true, import: 'default' })
export const catalog = campaign(
  Object.entries(files).map(([file, raw]) => {
    const level = loadLevel(raw)
    if (file !== './level-' + String(level.number).padStart(3, '0') + '.json')
      throw Error('Level number does not match filename ' + file)
    return level
  }),
)
