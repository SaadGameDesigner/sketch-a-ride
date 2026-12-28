import { loadLevel } from './level'
import review from './templates/environments.json'
import { environments, type Environment } from './level'

// This module is imported exclusively inside the development branch in main.ts.
import { catalog } from './catalog'
const templates = import.meta.glob('./templates/T??.json', { import: 'default' })
export async function previewLevel(value: string) {
  if (/^T(0[1-9]|10)$/.test(value)) {
    const get = templates['./templates/' + value + '.json']
    if (!get) throw new Error('Missing template ' + value)
    const level = loadLevel(await get())
    if (level.template !== value) throw new Error('Mismatched template ' + value)
    const environment = review[level.template] as Environment
    if (!environments.includes(environment)) throw new Error('Unknown review environment ' + environment)
    level.environment = environment
    level.templatePreview = true
    return level
  }
  const number = Number(value)
  const level = catalog.find((entry) => entry.number === number)
  if (!/^\d{1,3}$/.test(value) || !level) throw new Error('No level configuration for ' + value)
  return level
}

// Explicit designer review only. Nothing here writes to browser storage or
// runs for a numeric level preview, including ?preview=100.
export function reviewProfile(ending: boolean) {
  const ids = catalog.map(level => level.id)
  let value = ending ? JSON.stringify({
    version: 2,
    completed: ids,
    collected: ids.filter((_, i) => i % 4 !== 1),
    flips: ids.filter((_, i) => i % 5 === 2),
    wallet: 0,
  }) : null
  return {
    getItem: () => value,
    setItem: (_key: string, text: string) => { value = text },
  }
}
