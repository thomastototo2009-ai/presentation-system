// npm run test:questions — the shared question file is valid, the science checks out, and
// nothing that leaves the scene carries a key before its reveal stop.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { questions, byCode, studentView, revealView, validate } from './questions.mjs';
import { aminoAcid } from '../src/geneticCode.js';
import { STOPS, publicStop } from '../src/story.js';

const KEY = { 'Q-A1': 'C', 'Q-A2': 'C', 'Q-A3': 'A', 'Q-A4': 'B', 'Q-A5': 'A', 'Q-B1': 'D', 'Q-B2': 'C', 'Q-B3': 'D', 'Q-B4': 'B', 'Q-B5': 'D', 'Q-B6': 'B' };
const SECRET = ['correct_index', 'reveal_en', 'figure'];

test('all 11 approved questions with the approved keys', () => {
  assert.deepEqual(questions.map((q) => q.code).sort(), Object.keys(KEY).sort());
  for (const q of questions) assert.equal('ABCD'[q.correct_index], KEY[q.code], q.code);
});

test('student view carries the question only', () => {
  for (const q of questions) {
    const v = studentView(q);
    for (const k of Object.keys(v)) assert.ok(['id', 'code', 'stem_en', 'context_en', 'options_en'].includes(k), `${q.code}: ${k}`);
    for (const k of SECRET) assert.ok(!(k in v), `${q.code}: ${k}`);
    assert.ok(!JSON.stringify(v).includes(q.reveal_en), q.code);
  }
});

test('reveal view carries the key and the reveal line', () => {
  for (const q of questions) assert.deepEqual(revealView(q), { id: q.id, code: q.code, correct_index: q.correct_index, reveal_en: q.reveal_en });
});

test('every question is in the journey once, with its reveal right after it', () => {
  const asked = STOPS.filter((s) => s.question).map((s) => s.qid);
  assert.deepEqual([...asked].sort(), Object.keys(KEY).sort());
  STOPS.forEach((s, i) => { if (s.question) assert.ok(STOPS[i + 1].reveal && STOPS[i + 1].qid === s.qid, s.id); });
});

test('public stop data has no key until the reveal stop is reached', () => {
  for (const s of STOPS) {
    const pub = JSON.stringify(publicStop(s));
    for (const k of SECRET) assert.ok(!pub.includes(k), `${s.id}: ${k}`);
  }
  for (const s of STOPS.filter((x) => x.reveal)) assert.ok('correct_index' in publicStop(s, { revealed: true }).answer, s.id);
  for (const s of STOPS) for (const k of SECRET) assert.ok(!(k in s), `raw STOPS ${s.id}: ${k}`);
});

test('the phone text names the sequence the screen draws', () => {
  for (const q of questions.filter((x) => x.figure)) {
    const shown = q.figure.type === 'codons' ? q.figure.seq : q.figure.rows.find((r) => !r.answer).seq;
    assert.ok(q.context_en.includes(shown), `${q.code}: context should quote ${shown}`);
  }
});

test('phone text is plain student text (Q-B5 context without the stage direction)', () => {
  assert.equal(byCode('Q-B5').context_en, "Template DNA strand (3' to 5'): TAGCCA");
  for (const q of questions) assert.ok(!/label as|—\s*label/i.test(studentView(q).context_en ?? ''), q.code);
});

test('the science checks out', () => {
  const DNA = { A: 'T', T: 'A', C: 'G', G: 'C' }, RNA = { A: 'U', T: 'A', C: 'G', G: 'C' };
  const pair = (seq, map) => [...seq].map((b) => map[b] ?? b).join('');
  for (const [code, map] of [['Q-A3', DNA], ['Q-B5', RNA]]) {
    const q = questions.find((x) => x.code === code);
    const [tpl, ans] = q.figure.rows;
    assert.equal(ans.seq, pair(tpl.seq, map), code);
    assert.equal(q.options_en[q.correct_index], ans.seq, code);
  }
  const a5 = questions.find((x) => x.code === 'Q-A5');
  assert.equal(a5.figure.seq.split(' ').map(aminoAcid).join(' – '), a5.options_en[a5.correct_index]);
});

test('validate rejects bad records', () => {
  const ok = { id: 'z', code: 'Q-Z1', stem_en: 's', options_en: ['a', 'b', 'c', 'd'], correct_index: 0, reveal_en: 'r' };
  assert.throws(() => validate([{ ...ok, options_en: ['a', 'b', 'c'] }]));
  assert.throws(() => validate([{ ...ok, correct_index: 4 }]));
  assert.throws(() => validate([{ ...ok, reveal_en: '' }]));
  assert.throws(() => validate([ok, { ...ok, id: 'y' }]));
  assert.throws(() => validate([{ ...ok, context_en: 'TAGCCA — label as template strand on screen' }]));
  assert.doesNotThrow(() => validate([ok]));
});
