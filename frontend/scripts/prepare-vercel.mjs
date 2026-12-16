import { cp, mkdir, writeFile } from 'node:fs/promises'

const origin = process.env.BACKEND_ORIGIN
try {
  const url = new URL(origin)
  if (url.protocol !== 'https:' || url.origin !== origin ||
      !url.hostname.endsWith('.onrender.com') || url.port) throw Error()
} catch {
  throw Error('BACKEND_ORIGIN must be the exact HTTPS origin of the Render service.')
}

const output = new URL('../.vercel/output/', import.meta.url)
await mkdir(output, { recursive: true })
await cp(new URL('../dist/', import.meta.url), new URL('static/', output), { recursive: true })
await writeFile(new URL('config.json', output), JSON.stringify({
  version: 3,
  routes: [
    { src: '^(/api(?:/.*)?)$', dest: origin + '$1' },
    { handle: 'filesystem' },
    { src: '^/(?!assets(?:/|$)).*$', dest: '/index.html', methods: ['GET', 'HEAD'] },
  ],
}, null, 2))
