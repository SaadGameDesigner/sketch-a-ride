import { loadLevel } from './level'
import review from './templates/environments.json'
import { environments, type Environment } from './level'

// This module is imported exclusively inside the development branch in main.ts.
const files = import.meta.glob('./level-*.json', { import: 'default' })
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
  const file = files['./level-' + String(number).padStart(3, '0') + '.json']
  if (!/^\d{1,3}$/.test(value) || !file) throw new Error('No level configuration for ' + value)
  const level = loadLevel(await file())
  if (level.number !== number) throw new Error('Level number does not match filename: ' + value)
  return level
}
