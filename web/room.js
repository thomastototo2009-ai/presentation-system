import { current, label } from './journey.js'

const el = (id) => document.getElementById(id)
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function request(path, token, msg, signal) {
  const res = await fetch('/api/rooms' + path, {
    method: msg ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token ?? '') },
    body: JSON.stringify(msg),
    signal,
    keepalive: msg?.type === 'room_close',
  })
  if (!res.ok) throw Object.assign(Error('Room unavailable'), { status: res.status })
  return { body: await res.json(), revision: Number(res.headers.get('X-Revision')) }
}

// Navigation is synchronous. A single writer reconciles the latest desired checkpoint
// independently of the long poll, including advances made while disconnected.
export function answering(showInvite) {
  let session,
    stage = 1,
    creating = false
  const revealed = new Set()
  const toggle = el('room')
  function draw() {
    const s = session
    const stop = current(stage)
    const stats = s?.stats
    const live = s?.online && s.synced === s.seq
    showInvite(live ? s.link : null)
    toggle.textContent = creating ? 'Opening…' : s ? 'Close room' : 'Open room'
    toggle.disabled = creating
    el('roomStatus').textContent = live
      ? 'Room ' + s.roomCode + ' · ' + stats.joined + ' joined'
      : s?.online
        ? 'Room ' + s.roomCode + ' · updating'
        : s
          ? 'Reconnecting · hands up'
          : 'Hands up · offline'
    el('votes').textContent = stop.question
      ? live
        ? stats.answered + ' answered' + (stats.revealed ? ' · already revealed' : '')
        : 'Ask for a show of hands'
      : 'Questions at 05 · 09 · 13 · 16 · 19'
    el('bars').replaceChildren(
      ...(stop.options ?? []).map((option, i) => {
        const row = document.createElement('div')
        const count = live && stats.stageId === stop.id ? stats.counts[i] : 0
        const bar = document.createElement('meter')
        bar.max = stats?.answered || 1
        bar.value = count
        row.append(label(option, i))
        if (live) row.append(bar, String(count))
        return row
      }),
    )
  }
  function update(s, { body, revision }) {
    if (session !== s || revision < s.revision) return
    s.revision = revision
    s.stats = body.find((event) => event.type === 'aggregate')
    s.synced = s.stats.seq
    s.online = true
    draw()
  }
  function failure(s, error) {
    if (session !== s) return
    if ([403, 404, 410].includes(error.status)) {
      session = null
      s.abort.abort()
    }
    s.online = false
    draw()
  }
  async function poll(s) {
    while (session === s) {
      try {
        update(s, await request(s.path + '?after=' + s.revision, s.hostToken, undefined, s.abort.signal))
      } catch (error) {
        failure(s, error)
        await delay(1200)
      }
    }
  }
  async function sync(s) {
    if (s.writing) return
    s.writing = true
    while (session === s && s.synced !== s.seq) {
      const stop = current(stage)
      try {
        update(
          s,
          await request(
            s.path,
            s.hostToken,
            {
              type: 'sync',
              seq: s.seq,
              stageId: stop.question ? stop.id : null,
              revealed: [...revealed],
            },
            s.abort.signal,
          ),
        )
      } catch (error) {
        failure(s, error)
        await delay(1200)
      }
    }
    s.writing = false
  }
  function close() {
    const s = session
    if (!s) return
    session = null
    s.abort.abort()
    draw()
    request(s.path, s.hostToken, { type: 'room_close', hostToken: s.hostToken }).catch(() => {})
  }
  addEventListener('pagehide', close)
  addEventListener('offline', () => {
    if (session) failure(session, {})
  })
  toggle.onclick = async () => {
    if (session) return close()
    revealed.clear()
    creating = true
    draw()
    try {
      const { body } = await request('', null, { type: 'create_room' })
      session = { ...body, path: '/' + body.roomCode, seq: 1, revision: 0, abort: new AbortController() }
      sync(session)
      poll(session)
    } catch {
      el('roomStatus').textContent = 'Room unavailable · hands up'
    } finally {
      creating = false
      toggle.disabled = false
      toggle.textContent = session ? 'Close room' : 'Retry room'
    }
  }
  draw()
  fetch('/api/config')
    .then((r) => r.json())
    .then(({ enabled }) => {
      toggle.hidden = !enabled
    })
    .catch(() => {})
  return (target) => {
    if (target === stage) return
    const previous = current(stage)
    if (target > stage && previous.question) revealed.add(previous.id)
    stage = target
    if (session && (previous.question || current(stage).question)) {
      session.seq++
      sync(session)
    }
    draw()
  }
}
