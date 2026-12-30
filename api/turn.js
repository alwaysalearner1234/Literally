import { respond } from '../src/alien.mjs'
import { tooMany } from '../src/limit.mjs'

function json(status, body = {}) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
}

export default {
  async fetch(request) {
    const headers = request.headers
    if (request.method !== 'POST') return json(405)
    if (!headers.get('content-type')?.startsWith('application/json')) return json(415)
    const origin = headers.get('origin')
    if (origin && origin !== new URL(request.url).origin) return json(403)
    if (tooMany(headers.get('x-real-ip') || 'unknown')) return json(429)
    if (Number(headers.get('content-length')) > 64000) return json(413)
    try {
      const raw = await request.text()
      if (raw.length > 16000) return json(413)
      const result = await respond(JSON.parse(raw))
      return json(result.error ? 503 : 200, result)
    } catch {
      return json(400)
    }
  },
}
