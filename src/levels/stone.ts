import type { Platform } from './one'

// The stepped edges of the masonry are shared by the painting and fixtures.
export function courses(platform: Platform) {
  const { x, y, width, height, wall } = platform
  if (!wall) return [platform]
  const rows = []
  const steps =
    wall === 'left' ? [0, 6, 35, 20, 35, 34, 48, 48, 62, 61] : [0, 7, 23, 18, 33, 29, 45, 40, 55, 51]
  for (let i = 0, dy = 0; dy < height; i++) {
    const h = Math.min(height - dy, i === 0 ? 22 : 39)
    const inset = steps[i % steps.length]
    rows.push({ x: x + (wall === 'right' ? inset : 0), y: y + dy, width: width - inset, height: h })
    dy += h
  }
  return rows
}
