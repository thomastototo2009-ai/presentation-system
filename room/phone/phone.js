const el = (selector) => document.querySelector(selector)
const code = location.hash.slice(1)
const path = '/rooms/' + code
const key = 'journey-' + code
// Only a timing-test QR opts in. Ordinary classroom joins send no timing data.
const timed = new URLSearchParams(location.search).get('timing') === '1'
let clock, joinedMs
async function calibrate() {
  for (let i = 0; i < 5; i++) {
    const start = performance.now()
    const server = await (await fetch('/clock', { cache: 'no-store' })).json()
    const end = performance.now()
    const rtt = end - start
    if (!clock || rtt < clock.rtt) clock = { rtt, offset: server - (start + end) / 2 }
  }
}
let id,
  revision = -1,
  socket,
  active = 0,
  displayed
try {
  id = localStorage.getItem(key)
} catch {}
const status = (text) => (el('#status').textContent = text)
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
async function api(body, query = '') {
  const res = await fetch(path + query, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (id ?? '') },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(query ? 25000 : 5000),
  })
  if (!res.ok) throw Object.assign(Error(), { status: res.status })
  return res.json()
}
function render(event) {
  if (event.type !== 'pad' || event.revision < revision) return
  revision = event.revision
  // Another student voting must never replace a button under a finger.
  const display = JSON.stringify([event.question, event.choice, event.closed])
  if (display === displayed) return
  displayed = display
  el('#retry').hidden = true
  const q = event.question
  const choice = event.choice
  const revealed = q?.correct_index !== undefined
  el('h1').textContent = q?.stem_en ?? 'Watch the big screen'
  el('#context').textContent = q?.context_en ?? ''
  el('#why').textContent = revealed ? q.reveal_en : ''
  status(
    !q
      ? 'Joined · waiting for a question'
      : revealed
        ? 'Answer · ' + 'ABCD'[q.correct_index]
        : choice !== null
          ? 'Answer saved · ' + 'ABCD'[choice]
          : event.closed
            ? 'Voting closed'
            : 'Choose one answer',
  )
  if (timed && joinedMs === undefined) {
    joinedMs = Math.round(performance.now())
    calibrate().catch(() => {})
  }
  el('section').replaceChildren(
    ...(q?.options_en ?? []).map((text, i) => {
      const button = document.createElement('button')
      button.textContent = 'ABCD'[i] + '   ' + text
      button.disabled = event.closed || choice !== null
      button.classList.toggle('selected', choice === i)
      button.classList.toggle('correct', q.correct_index === i)
      button.onclick = async () => {
        const timing =
          timed && clock
            ? { joinedMs, tap: Math.round(performance.now() + clock.offset), rtt: Math.ceil(clock.rtt) }
            : undefined
        for (const b of el('section').children) b.disabled = true
        status('Sending…')
        try {
          const messages = await api({ type: 'answer', stageId: q.id, choice: i, timing })
          messages.forEach(render)
        } catch {
          // Read back the authoritative choice even when the POST acknowledgement was lost.
          connect()
        }
      }
      return button
    }),
  )
}
function stream(run) {
  return new Promise((resolve) => {
    const ws = (socket = new WebSocket(location.origin.replace(/^http/, 'ws') + path, 'itp.' + id))
    const timer = setTimeout(() => ws.close(), 4000)
    ws.onmessage = (e) => {
      clearTimeout(timer)
      if (run === active) render(JSON.parse(e.data))
    }
    ws.onclose = () => {
      clearTimeout(timer)
      resolve()
    }
  })
}
async function connect() {
  const run = ++active
  displayed = undefined
  for (const button of el('section').children) button.disabled = true
  socket?.close()
  el('#retry').hidden = true
  let failures = 0
  while (run === active) {
    try {
      const joined = await api({ type: 'join', roomCode: code })
      if (run !== active) return
      if (id !== joined.studentId) revision = -1
      id = joined.studentId
      try {
        localStorage.setItem(key, id)
      } catch {}
      const initial = await api()
      if (run !== active) return
      initial.forEach(render)
      await stream(run)
      // Networks that block upgrades keep exactly the same answer contract.
      while (run === active) {
        const messages = await api(undefined, '?after=' + revision)
        if (run !== active) return
        if (!messages.length) throw Error()
        messages.forEach(render)
      }
    } catch (error) {
      if (run !== active) return
      if ([404, 410, 409].includes(error.status)) {
        if (error.status !== 409) {
          try {
            localStorage.removeItem(key)
          } catch {}
        }
        el('h1').textContent = el('#context').textContent = el('#why').textContent = ''
        status(error.status === 409 ? 'Room full' : 'Room closed or unknown')
        el('section').replaceChildren()
        el('form').hidden = false
        return
      }
      displayed = undefined
      status('Reconnecting · raise your hand if needed')
      el('#retry').hidden = false
      await pause(Math.min(5000, 500 * 2 ** failures++))
    }
  }
}
el('form').onsubmit = (e) => {
  e.preventDefault()
  location.hash = el('input').value
}
addEventListener('hashchange', () => location.reload())
if (/^\d{6}$/.test(code)) {
  el('#room').textContent = code
  el('#retry').onclick = connect
  addEventListener('online', connect)
  addEventListener('offline', () => {
    status('Offline · raise your hand')
    for (const b of el('section').children) b.disabled = true
  })
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) connect()
  })
  connect()
} else {
  status('')
  el('form').hidden = false
}
