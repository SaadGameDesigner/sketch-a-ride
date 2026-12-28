import data from './phase2.json'
import { loadLevel } from '../../src/levels/level'

// Original physics and drawing fixtures predate the wider campaign ledges.
export const migrated = loadLevel(data)
