/**
 * Verifica online che ogni foto usata da GymForge risponda davvero (HEAD 200, image/*).
 * Uso: npm run check:media
 */
import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' })
try {
  const media = await server.ssrLoadModule('/src/data/media/media.ts')
  const { CATALOG } = await server.ssrLoadModule('/src/data/catalog/index.ts')
  const ids = new Set([...Object.values(media.LIBRARY_MEDIA), ...media.MACHINE_MEDIA_RULES.map(([, id]) => id)])
  const urls = [...ids].flatMap((id) => media.mediaImages(id))
  const missing = CATALOG.filter((m) => !m.imageUrl).map((m) => m.name)

  let failures = 0
  for (let i = 0; i < urls.length; i += 12) {
    await Promise.all(
      urls.slice(i, i + 12).map(async (url) => {
        const res = await fetch(url, { method: 'HEAD' }).catch(() => null)
        const ok = res?.ok && res.headers.get('content-type')?.startsWith('image/')
        if (!ok) {
          failures++
          console.log(`  ✗  ${res?.status ?? 'rete'}  ${url}`)
        }
      }),
    )
  }
  console.log(`${urls.length} immagini verificate (${ids.size} esercizi del dataset), ${failures} non raggiungibili.`)
  console.log(`Macchinari senza foto: ${missing.length ? missing.join(', ') : 'nessuno'}`)
  process.exitCode = failures ? 1 : 0
} finally {
  await server.close()
}
