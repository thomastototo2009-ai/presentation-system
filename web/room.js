import { label } from './journey.js'
import { questions } from '../visual/content/questions.mjs'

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
    pollState = null,
    creating = false,
    closing = null,
    closeStatus = null
  const revealed = new Set()
  const toggle = el('room')
  function draw() {
    const s = session
    const q = pollState
    const stats = s?.stats
    const live = s?.online && s.synced === s.seq
    // Only send a final, matching snapshot to the audience, after host acknowledgement.
    const result =
      live && q?.reveal && stats.revealed && stats.stageId === q.id && stats.answered > 0
        ? { code: q.code, counts: stats.counts }
        : null
    showInvite(live ? s.link : null, !!s, result)
    toggle.textContent = creating ? 'Opening…' : s ? 'Close room' : 'Open room'
    toggle.disabled = creating || !!closing
    if (closing) toggle.textContent = 'Closing…'
    el('roomStatus').textContent = live
      ? 'Room ' + s.roomCode + ' · ' + stats.joined + ' joined'
      : s?.online
        ? 'Room ' + s.roomCode + ' · updating'
        : s
          ? 'Reconnecting · hands up'
          : (closeStatus ?? 'Hands up · offline')
    el('votes').textContent = q
      ? live
        ? stats.answered + ' answered' + (stats.revealed ? ' · voting closed' : '')
        : 'Ask for a show of hands'
      : questions.length + ' questions · ' + revealed.size + ' revealed'
    el('bars').replaceChildren(
      ...(q?.options_en ?? []).map((option, i) => {
        const row = document.createElement('div')
        const count = live && stats.stageId === q.id ? stats.counts[i] : 0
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
      try {
        update(
          s,
          await request(
            s.path,
            s.hostToken,
            {
              type: 'sync',
              seq: s.seq,
              stageId: pollState?.id ?? null,
              showAnswer: !!pollState?.reveal,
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
  async function close() {
    if (!session) return
    const s = session
    session = null
    closing = s
    s.abort.abort()
    closeStatus = 'Closing room…'
    draw()
    // Keep only the host credential for retry. Never claim deletion during an outage.
    let wait = 1000
    while (closing === s) {
      try {
        await request(s.path, s.hostToken, { type: 'room_close' })
        break
      } catch (error) {
        if ([404, 410].includes(error.status)) break
        closeStatus = 'Close pending · retrying · keep presenter open'
        draw()
        await delay(wait)
        wait = Math.min(15000, wait * 2)
      }
    }
    closing = null
    closeStatus = 'Room closed · hands up'
    draw()
  }
  addEventListener('pagehide', () => {
    const s = session ?? closing
    if (s) request(s.path, s.hostToken, { type: 'room_close' }).catch(() => {})
  })
  addEventListener('offline', () => {
    if (session) failure(session, {})
  })
  toggle.onclick = async () => {
    if (session) return close()
    closeStatus = null
    revealed.clear()
    if (pollState?.reveal) revealed.add(pollState.id)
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
  return (next) => {
    if (pollState?.id === next?.id && pollState?.reveal === next?.reveal) return
    pollState = next
    if (next?.reveal) revealed.add(next.id)
    if (session) {
      session.seq++
      sync(session)
    }
    draw()
  }
}
