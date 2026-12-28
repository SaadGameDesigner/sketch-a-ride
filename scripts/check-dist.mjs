import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
const root = 'dist'
let bytes = 0
for (const file of readdirSync(root, { recursive: true })) {
  const path = join(root, file)
  if (!statSync(path).isFile()) continue
  if (
    /^assets[\\/](01-alpine|02-rooftops|03-pine-forest|04-canyons|05-moonlit)-[\w-]+\.webp$/.test(file)
  ) {
    bytes += statSync(path).size
    continue
  }
  if (
    !/^(planck-MIT\.txt|index\.html|assets[\\/][\w.-]+\.(css|js|woff2)|fonts[\\/][\w-]+-OFL\.txt)$/.test(
      file,
    )
  )
    throw Error('Unexpected build file ' + file)
  if (
    /audioPreview|audio-lab|Audio Preview|phase-4-design|Sketch-a-Ride-Phase-4|coin-routes|design-brief|design-revision|Sketch-a-Ride-3B-Revision|T09-composition|study-t\d\d|level-01-reference|qa-local|verify-rides|campaign-verification|approved-gameplay|__rideQA|data:image\/(png|webp|jpeg)/i.test(
      readFileSync(path, 'utf8'),
    )
  )
    throw Error('Private or test content in ' + file)
  bytes += statSync(path).size
}
console.log('Checked production files, ' + bytes + ' bytes.')
