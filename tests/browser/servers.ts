import { createServer, preview } from 'vite'

// Own the two test servers directly, so a Windows test run never has to
// terminate a shell process tree or interfere with a live manual playtest.
export default async function servers() {
  const local = { host: '127.0.0.1', strictPort: true }
  const dev = await createServer({
    cacheDir: 'node_modules/.vite-playwright',
    server: { ...local, port: 5180 },
  })
  await dev.listen()
  try {
    const built = await preview({ preview: { ...local, port: 4180 } })
    return async () => {
      await Promise.all([built.close(), dev.close()])
    }
  } catch (e) {
    await dev.close()
    throw e
  }
}
