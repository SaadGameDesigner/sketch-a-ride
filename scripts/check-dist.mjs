import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
const root = 'dist'
let bytes = 0
for (const file of readdirSync(root, { recursive: true })) {
  const path = join(root, file)
  if (!statSync(path).isFile()) continue
  if (
    !/^(planck-MIT\.txt|index\.html|assets[\\/][\w.-]+\.(css|js|woff2)|fonts[\\/][\w-]+-OFL\.txt)$/.test(
      file,
    )
  )
    throw Error('Unexpected build file ' + file)
  if (
    /design-brief|level-01-reference|approved-gameplay|__rideQA|data:image\/(png|webp|jpeg)/i.test(
      readFileSync(path, 'utf8'),
    )
  )
    throw Error('Private or test content in ' + file)
  bytes += statSync(path).size
}
console.log('Checked production files, ' + bytes + ' bytes.')
