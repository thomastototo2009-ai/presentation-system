import * as core from './core.js'
import lesson from '../../../packages/contracts/src/lesson-body-to-dna.json' with { type: 'json' }
import { stageView } from '../../../packages/contracts/src/machine.ts'
export { createRoom, fail } from './core.js'

const stages = lesson.stages
export function apply(room, msg, credential) {
  if (msg?.type === 'join') {
    if (room.students.length >= 200 && !room.students.includes(credential)) core.fail(409, 'Room full')
    return core.apply(room, msg, credential)
  }
  if (msg?.type === 'answer') {
    if (!room.active) core.fail(409, 'Question closed')
    return core.apply(room, msg, credential)
  }
  if (credential !== room.host) core.fail(403, 'Host required')
  if (msg?.type === 'room_close') return core.apply(room, msg, credential)
  if (msg?.type !== 'sync' || !Number.isSafeInteger(msg.seq) || !Array.isArray(msg.revealed))
    core.fail(400, 'Expected checkpoint')
  if (msg.seq <= (room.seq ?? 0)) return
  room.seq = msg.seq
  // A visual stop need not be a poll. Reconcile the five checkpoints atomically
  // so a reconnect never opens intermediate questions or erases earlier votes.
  for (const id of msg.revealed) {
    const index = stages.findIndex((s) => s.id === id)
    if (index < 0) core.fail(400, 'Unknown checkpoint')
    const round = room.rounds[id]
    if (!round || round.revealed) continue
    room.index = index
    if (Object.keys(round.answers).length) core.apply(room, { type: 'reveal', stageId: id }, credential)
    else round.revealed = true // hands-up only
    room.lastReveal = id
  }
  room.active = msg.stageId
  if (room.active === null) {
    if (room.lastReveal) room.index = stages.findIndex((s) => s.id === room.lastReveal)
    return
  }
  room.index = stages.findIndex((s) => s.id === room.active)
  if (room.index < 0) core.fail(400, 'Unknown checkpoint')
  if (!room.rounds[room.active])
    core.apply(room, { type: 'question_open', stageId: room.active }, credential)
}

export function snapshot(room, identity) {
  const stage = stages[room.index]
  const round = room.rounds[stage.id]
  const visible = room.active || room.lastReveal
  const events = visible ? core.snapshot(room, identity) : []
  if (identity === room.host) {
    const stats = events.find((m) => m.type === 'aggregate') ?? {
      type: 'aggregate',
      joined: room.students.length,
      counts: [],
      answered: 0,
    }
    return [{ ...stats, revealed: !!round?.revealed, seq: room.seq ?? 0 }]
  }
  if (!room.students.includes(identity)) return []
  const safe = events.filter((m) => m.type !== 'aggregate')
  safe.push({
    type: 'pad',
    revision: room.revision,
    stage: visible ? stageView(stage, 'student', round.revealed) : null,
    choice: visible ? (round.answers[identity] ?? null) : null,
  })
  return safe
}
