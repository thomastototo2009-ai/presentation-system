// Only room traffic leaves loopback. Keep the room-creation secret in Node.
export function roomProxy({ url, secret } = {}) {
  if (url) {
    const target = new URL(url)
    if (target.origin !== url || (target.protocol !== 'https:' && target.hostname !== '127.0.0.1'))
      throw Error('ROOM_URL must be an HTTPS origin without a trailing slash')
  }
  return async (req, res) => {
    const reply = (status, body, revision = '') => {
      if (!res.destroyed)
        res
          .writeHead(status, {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store',
            'X-Revision': revision,
          })
          .end(body)
    }
    const origin = 'http://' + req.headers.host
    if (req.headers.origin && req.headers.origin !== origin) return reply(403, '{}')
    if (req.url === '/api/config') return reply(200, JSON.stringify({ enabled: !!(url && secret) }))
    const path = req.url.slice(4)
    if (
      !url ||
      !secret ||
      !/^\/rooms(?:\/\d{6}(?:\?after=\d+)?)?$/.test(path) ||
      !['GET', 'POST'].includes(req.method) ||
      (req.method === 'POST' && req.headers.origin !== origin)
    )
      return reply(403, '{}')
    const create = path === '/rooms'
    const abort = new AbortController()
    res.on('close', () => abort.abort())
    try {
      let body = ''
      for await (const chunk of req) {
        body += chunk
        if (body.length > 4096) return reply(413, '{}')
      }
      const upstream = await fetch(url + path, {
        redirect: 'error',
        method: req.method,
        body: body || undefined,
        headers: {
          'Content-Type': 'application/json',
          Authorization: create ? 'Bearer ' + secret : (req.headers.authorization ?? ''),
        },
        signal: AbortSignal.any([abort.signal, AbortSignal.timeout(path.includes('?') ? 25000 : 4500)]),
      })
      const result = await upstream.json()
      if (create && upstream.ok) result.link = url + '/#' + result.roomCode
      reply(upstream.status, JSON.stringify(result), upstream.headers.get('X-Revision') ?? '')
    } catch {
      reply(503, '{}')
    }
  }
}
