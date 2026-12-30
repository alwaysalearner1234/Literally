import { createServer } from 'node:http'
import { stat, readFile } from 'node:fs/promises'
import { parseEnv } from 'node:util'
import { createReadStream } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { extname, resolve, sep } from 'node:path'
import { providers, respond } from './src/alien.mjs'
const root = fileURLToPath(new URL('.', import.meta.url))
async function configuration() {
  try {
    return { ...parseEnv(await readFile(resolve(root, '.env'), 'utf8')), ...process.env }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    return process.env
  }
}
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8',
}
const limits = new Map()
function tooMany(ip) {
  const now = Date.now()
  for (const [k, v] of limits) if (v.end < now) limits.delete(k)
  if (!limits.has(ip)) limits.set(ip, { end: now + 60000, count: 0 })
  return ++limits.get(ip).count > 36
}
export async function makeServer(dev = false, config = configuration, request = fetch) {
  const dist = resolve(root, 'dist')
  if (!dev) await stat(resolve(dist, 'index.html'))
  const vite = dev
    ? await (await import('vite')).createServer({ server: { middlewareMode: true }, appType: 'spa' })
    : null
  const server = createServer(async (req, res) => {
    const send = (code, object) => {
      res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(object))
    }
    try {
      const path = new URL(req.url, 'http://localhost').pathname
      if (path === '/api/turn') {
        if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json'))
          return send(400, {})
        if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
          return send(403, {})
        if (tooMany(req.socket.remoteAddress)) return send(429, {})
        let raw = ''
        req.setEncoding('utf8')
        for await (const chunk of req) {
          raw += chunk
          if (raw.length > 16000) return send(413, {})
        }
        const turn = await respond(JSON.parse(raw), await config(), request)
        return send(turn.error ? 503 : 200, turn)
      }
      if (dev) return vite.middlewares(req, res)
      const name = resolve(dist, '.' + (path === '/' ? '/index.html' : decodeURIComponent(path)))
      const type = types[extname(name)]
      if (!name.startsWith(dist + sep) || !type || !(await stat(name)).isFile()) return send(404, {})
      res.writeHead(200, {
        'Content-Type': type,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': path.startsWith('/assets/')
          ? 'public, max-age=31536000, immutable'
          : 'no-cache',
      })
      createReadStream(name)
        .on('error', () => res.destroy())
        .pipe(res)
    } catch {
      return send(req.url.startsWith('/api/') ? 400 : 404, {})
    }
  })
  if (vite) server.once('close', () => vite.close())
  return server
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const server = await makeServer(process.argv.includes('--dev'))
  const env = await configuration()
  const host = env.HOST || '127.0.0.1'
  server.listen(Number(env.PORT || 4173), host, () => {
    console.log('Literally · http://' + host + ':' + server.address().port)
    console.log(
      'Pip · ' +
        (providers(env)
          .map((p) => p.source)
          .join(' → ') || 'waiting for keys in .env'),
    )
  })
}
