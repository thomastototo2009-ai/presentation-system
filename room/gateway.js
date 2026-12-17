import backend, { Room as PlatformRoom } from './index.js'

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname
    if (path === '/clock' && request.method === 'GET')
      return Response.json(Date.now(), { headers: { 'Cache-Control': 'no-store' } })
    if (
      path === '/rooms' &&
      (!env.ROOM_SECRET || request.headers.get('Authorization') !== 'Bearer ' + env.ROOM_SECRET)
    )
      return new Response(null, { status: 403 })
    if (path.startsWith('/rooms')) return backend.fetch(request, env)
    return env.ASSETS.fetch(request)
  },
}

export class Room extends PlatformRoom {
  async fetch(request) {
    const response = await super.fetch(request)
    if (response.status === 201) await this.ctx.storage.setAlarm(Date.now() + 4 * 3600000)
    return response
  }
  async alarm() {
    await this.ctx.storage.deleteAll()
    for (const peer of this.ctx.getWebSockets()) peer.close(1000, 'Room expired')
    for (const wake of this.waiters) wake()
  }
}
