import * as core from './core.js'
import { lesson } from '../../../../room/lesson.js'
import { byCode, studentView, revealView } from '../../../../visual/content/questions.mjs'
export { createRoom, fail } from './core.js'

const stages = lesson.stages
export function apply(room, msg, credential) {
  if (msg?.type === 'join') {
    if (room.students.length >= 200 && !room.students.includes(credential)) core.fail(409, 'Room full')
    return core.apply(room, msg, credential)
  }
  if (msg?.type === 'answer') {
    if (!room.active) core.fail(409, 'Question closed')
    core.apply(room, msg, credential)
    // Optional timing for a single-person verification. Never accept free text or
    // identities. These numbers have no bearing on authorisation or scoring.
    delete room.timing
    if (msg.timing && room.students.length === 1) {
      const { joinedMs, tap, rtt } = msg.timing
      if (
        [joinedMs, tap, rtt].every(Number.isSafeInteger) &&
        joinedMs >= 0 &&
        joinedMs < 120000 &&
        Math.abs(Date.now() - tap) < 30000 &&
        rtt >= 0 &&
        rtt < 5000
      )
        room.timing = { joinedMs, tap, rtt }
    }
    return
  }
  if (credential !== room.host) core.fail(403, 'Host required')
  if (msg?.type === 'room_close') return core.apply(room, msg, credential)
  if (
    msg?.type !== 'sync' ||
    !Number.isSafeInteger(msg.seq) ||
    typeof msg.showAnswer !== 'boolean' ||
    !Array.isArray(msg.revealed)
  )
    core.fail(400, 'Expected checkpoint')
  if (msg.seq <= (room.seq ?? 0)) return
  delete room.timing
  room.seq = msg.seq
  // Catch up even if the presenter passed a reveal while disconnected.
  // Only the final checkpoint can send an answer to phones.
  function select(id) {
    room.index = stages.findIndex((s) => s.id === id)
    if (room.index < 0) core.fail(400, 'Unknown checkpoint')
    if (!room.rounds[id]) core.apply(room, { type: 'question_open', stageId: id }, credential)
    return room.rounds[id]
  }
  for (const id of msg.revealed) {
    if (room.rounds[id]?.revealed) continue
    const round = select(id)
    if (Object.keys(round.answers).length) core.apply(room, { type: 'reveal', stageId: id }, credential)
    else round.revealed = true // hands-up vote
  }
  room.active = msg.stageId
  room.showAnswer = msg.showAnswer
  if (room.active !== null) select(room.active)
}

// These imports resolve from the private Worker build directory.
function phoneQuestion(stage, revealed) {
  const q = byCode(stage.title)
  return revealed ? { ...studentView(q), ...revealView(q) } : studentView(q)
}

export function snapshot(room, identity) {
  const stage = stages[room.index]
  const round = room.rounds[stage.id]
  const visible = room.active
  const events = visible ? core.snapshot(room, identity) : []
  if (identity === room.host) {
    const stats = events.find((m) => m.type === 'aggregate') ?? {
      type: 'aggregate',
      joined: room.students.length,
      counts: [],
      answered: 0,
    }
    return [{ ...stats, timing: room.timing, revealed: !!round?.revealed, seq: room.seq ?? 0 }]
  }
  if (!room.students.includes(identity)) return []
  const revealed = !!(visible && room.showAnswer && round.revealed)
  const safe = events.filter((m) => m.type === 'question_open' || (revealed && m.type === 'reveal'))
  safe.push({
    type: 'pad',
    revision: room.revision,
    question: visible ? phoneQuestion(stage, revealed) : null,
    closed: !!(visible && round.revealed),
    choice: visible ? (round.answers[identity] ?? null) : null,
  })
  return safe
}
