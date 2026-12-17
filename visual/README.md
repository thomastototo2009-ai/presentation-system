# Audience view: the haemoglobin journey (Phase 2)

This is the audience ("big screen") view of the whole journey, built to a keynote standard:

**human body → blood vessels → blood flow → red blood cell → haemoglobin → amino-acid sequence → DNA → transcription → translation → back to haemoglobin.**

It doesn't depend on Phase 1 and runs fully offline: three.js is vendored, the assets are local, and type uses the Mac's system font.

```
cd visual
npm install          # only needed for the capture tools; the page itself needs no install
npm run serve        # http://127.0.0.1:8080/
```

Open it in Chrome on the big screen (extended display, never mirrored). **F** toggles fullscreen and **H** shows frame rate and story position (development only; it's off by default).

## The 38 stops

Each stop is a guided position. You can rotate and zoom freely at a stop; **next** flies to the following stop.

There are **11 questions**, all multiple choice (A–D), all approved by Thomas. Each takes two stops at the same picture:

- **Question stop (❓).** The picture freezes and dims; a card shows the question, its options A–D and, for three questions, a figure (the strands, or the mRNA with a full codon chart). Students answer on their phones. The picture's own labels step back so nothing gives the answer away.
- **Reveal stop (✅).** **next** lights the correct option, dims the others and opens the one-line reveal beneath them; figures fill in their answer. The following **next** continues the journey.

| # | Stop | Fly-in | What is on screen |
|---|---|---|---|
| 1 | The human body | — | Whole glass human from BodyParts3D: arteries, veins, beating heart, skeleton. |
| 2 | Blood vessels | 4.6 s | Fly in to the chest and arm. Arterial tree with a pulse wave from the heart. |
| 3 | Blood flow | 5.6 s | Dive into the radial artery and glide down the lumen. Red cells stream past (Poiseuille profile). |
| 4 | Red blood cell | 4.4 s | Match one cell's speed. Biconcave shape (Evans–Fung). |
| 5–6 | ❓ Q-A1 + ✅ | 1.1 s + 0.8 s | "What inside a red blood cell grabs hold of oxygen?" → C, a protein. |
| 7 | Haemoglobin | 6.2 s | Dive through the membrane into the crowd; one real 2DN1 tetramer. |
| 8 | Oxygen binding | 3.8 s | Glass surfaces; haem, Fe²⁺, O₂. |
| 9 | Amino-acid sequence | 5.8 s | The β chain unspools into 146 beads. |
| 10–11 | ❓ Q-A2 + ✅ | 1.1 s + 0.8 s | "…If just one is wrong, what can happen?" → C, shape and function can change. |
| 12 | One wrong amino acid | 3.4 s | Bead 6 turns amber: Glu → Val, sickle-cell haemoglobin; GAG → GTG. |
| 13 | Where the instructions live | 7.4 s | Rewind to bone marrow. A young red cell (erythroblast) still has its nucleus; beside it, a mature red cell has none. |
| 14 | DNA | 6.4 s | Into the nucleus, past chromatin, to the β-globin gene leaving its nucleosomes. Labels: Histone proteins (the pink core), DNA wrapped around, β-globin gene. |
| 15–16 | ❓ Q-B1 + ✅ | 1.1 s + 0.8 s | "What characteristics describe a gene?" → D, all of these. |
| 17–18 | ❓ Q-A3 + ✅ | 1.1 s + 0.8 s | Strands figure: template 3′ TAC AAA CCG ATT 5′. "What is the sequence of the opposite DNA strand?" → A, ATG TTT GGC TAA. |
| 19 | Base pairs | 3.8 s | Close-up of the coloured pairs: A–T, C–G. |
| 20–21 | ❓ Q-B2 + ✅ | 4.6 s + 0.8 s | Transcription factors fly in and bind the promoter (CACCC, CCAAT, TATA boxes). → C, transcription factors (the reveal labels them). |
| 22–23 | ❓ Q-B3 + ✅ | 5.2 s + 0.8 s | RNA polymerase lands and starts copying; frozen mid-copy. → D, RNA polymerase (labelled at the reveal). |
| 24–25 | ❓ Q-B4 + ✅ | 1.1 s + 0.8 s | "What is RNA polymerase synthesizing?" → B, mRNA (labelled at the reveal). |
| 26 | Transcription | 3.2 s | RNA polymerase copies the gene into mRNA (U replaces T). |
| 27–28 | ❓ Q-B5 + ✅ | 1.1 s + 0.8 s | Strands figure: template strand 3′ TAGCCA 5′, also labelled in the scene. → D, AUCGGU. The callback to Q-A3's option B. |
| 29–30 | ❓ Q-B6 + ✅ | 1.1 s + 0.8 s | "Where does transcription take place in the cell?" → B, nucleus. |
| 31–32 | ❓ Q-A4 + ✅ | 1.1 s + 0.8 s | "Has a protein been made yet?" → B, no: mRNA is only the message. |
| 33 | mRNA leaves the nucleus | 6.4 s | The mRNA threads out through a nuclear pore into the cytoplasm. |
| 34 | Ribosome | 5.6 s | The two subunits assemble on the mRNA; codon AUG sits in the P site with its tRNA. |
| 35–36 | ❓ Q-A5 + ✅ | 1.1 s + 0.8 s | Wide card: mRNA 5′ AUG UUU GGC UAA 3′ beside a full codon chart. The reveal highlights the four codons and writes Met, Phe, Gly, Stop under them. → A. |
| 37 | Translation | 6.6 s | AUG = Met. tRNAs deliver amino acids codon by codon; the chain grows in the exit tunnel. |
| 38 | DNA → RNA → protein | 8.0 s | The chain folds into the β chain and assembles into haemoglobin. The central dogma is named only here. |

### Shared question file

`content/questions.json` is the **single source of truth** for the questions, on screen and on phones. It is Thomas's approved file, unchanged except for a screen-only `figure` on Q-A3, Q-B5 and Q-A5 (the data for the strands and codon-chart drawings) and one fix Thomas asked for: Q-B5's `context_en` lost its stage direction ("— label as template strand on screen"). `validate` now refuses presenter notes in any text a phone shows. Read it only through `content/questions.mjs`:

| Export | Gives | Where it may go |
|---|---|---|
| `questions`, `byCode('Q-A1')` | full records, validated on load | presenter machine only (they hold `correct_index`) |
| `studentView(q)` | `{id, code, stem_en, context_en?, options_en}` | phones, at any time |
| `revealView(q)` | `{id, code, correct_index, reveal_en}` | phones, only once the reveal stop is reached |

- `src/story.js` decides **where** each question is asked (`ask('Q-A1', L, …)`); the words all come from the file. Editing the file changes the screen and the polls together.
- The screen shows `stem_en`; a figure replaces `context_en` on screen (phones get `context_en` as text, so the phone question stands alone). Plain `'` and `"` are typeset as primes and curly quotes on screen only.
- **Secrecy.** No key leaves the scene before its reveal. `window.presentation.stops` carries student views only. The `presentation:stop` event carries `revealView` only on arrival at a reveal stop. Before the reveal the card's markup holds no marked option, no reveal line and no answer letters. The revealed markup is swapped in as the reveal begins.
- `npm run test:questions` checks the file and the science (pairing, codons) and that nothing public carries a key. `npm run test:advance` includes a browser check of the same thing (section 7).

**previous** replays the same path backwards at 1.8× speed.

**One input = one stop.** A fly-to only ever covers one leg, between two adjacent stops, and then holds at the stop indefinitely; nothing advances on its own.

- **Held keys and quick presses.** A held key's auto-repeat is ignored. Extra presses in the same direction during a fly-to are ignored, not queued.
- **Interrupting a fly-to.** Only an explicit opposite input interrupts it, and the journey returns to the stop it left.
- **Jumps.** For Home, End or a non-adjacent stage, the page cuts to the neighbouring stop and flies only the last leg.
- **Test.** `npm run test:advance` checks all of this in Chrome. Each stop is held for 10 s, forward and back, by keyboard and by `applyState`. Use `--quick` for 1 s holds.

Every visual parameter is a pure function of one story position `S` (0–37), so reverse playback is exact and frames can be captured deterministically. Most question stops share their scene with the stop before them, so only the card and the freeze change. Q-B2 and Q-B3 have scenes of their own: the factors binding, and transcription frozen mid-copy.

Science guardrail: transcription is shown **only** inside the erythroblast in bone marrow (stop 13 onwards). A circulating red cell has no nucleus, and the page never shows DNA or RNA inside one.

## Controls (backup only; gestures and voice belong to Phase 1)

| Input | Action |
|---|---|
| → · Space · PageDown | next |
| ← · PageUp | previous |
| Home / End | jump to the first / last stop (cuts to its neighbour, then flies the last leg) |
| R | reset view (eases back over 1.1 s) |
| drag / right-drag or shift-drag / wheel | rotate / pan / zoom |

URL options:

- `?input=none` switches off keyboard and mouse when a host app drives the page.
- `?stop=N` starts at stop N (0-based).
- `?adaptive=0` turns off adaptive resolution (see Performance).
- `?q=<scale>` sets a fixed internal render scale.
- `?maxpx=<pixels>` raises or lowers the internal pixel cap (default 2560×1440).

## Integration contract (for Codex and Phase 1)

`window.presentation` is the whole API. Nothing in Phase 1 was changed. Two ways to drive it; **use one or the other, not both**:

**1. Absolute state: a drop-in for the Phase 1 stage renderer** (`web/view.js` → `render(state)`):

```js
presentation.applyState({ stage, yaw, pitch, scale, x, y, frozen })  // same object the presenter broadcasts
```

- Phase 1 sign conventions are mapped for you. Stage is 1-based (1–38) and clamped to the 38 stops.
- **A stage change animates only the leg to that stage.** Re-sending the same state, which Phase 1 does continuously, never moves anything. A jump of several stages cuts to the neighbouring stop and flies the last leg.
- **Codex: `web/controls.js` caps the stage at 21 (`last = 21`). It must be raised to 38. Phase 2 does not touch `web/`, `room/` or `server.js`.**
- Question and reveal stops are ordinary stages: advance from a question to reveal its answer. Their freeze is built in, separate from Phase 1's `frozen`.
- View changes ease with a ~110 ms time constant, so a home/reset or stage change never snaps.
- A stage change triggers the fly-to.
- `frozen` pauses ambient motion (flowing cells, camera drift).

**2. Imperative:**

| Call | Meaning |
|---|---|
| `next()` / `previous()` / `goTo(i)` | Navigate; `i` is 0-based. |
| `reset()` | Ease the view back to the stop's scripted pose. |
| `rotate(dAz, dPol)` | Radians; positive az orbits the camera right, positive pol lifts it. |
| `zoom(factor)` | Factor > 1 moves closer; clamped to 0.45–3.5. |
| `pan(dx, dy)` | View fractions; positive moves content right/up; clamped to ±0.8. |
| `setFrozen(bool)`, `state()` | `state()` returns `{stop, id, name, question, reveal, qid, s, transitioning, frozen}`. |
| `renderInfo()` | Returns `{width, height, scale}`, the internal 3D resolution. |

- An event fires on arrival at a stop: `presentation:stop` with detail `{index, id, name, L, dur, …}`. A question stop adds `question` (the stem text) and `poll` (its `studentView`). A reveal stop adds `reveal: true`, `qid` and `answer` (its `revealView`). The key appears only in a reveal stop's event.
- `presentation.stops` lists every stop with the same public data, without any `answer`.
- Rotate, zoom and pan are ignored during a fly-to. The fly-to always starts from wherever the presenter left the view.

### For Codex: shared questions

Phase 2 did not touch `web/`, `room/` or `server.js`. On this branch they still carry the old five open questions, so these changes are needed before merge:

1. **One source.** Read the questions from `visual/content/questions.json` through `visual/content/questions.mjs`. Retire `options` in `web/journey.js` and `keys` in `room/lesson.js`. The Worker lesson can map each record to its `mc` interaction: `question` = `stem_en` (with `context_en` before it), `options` = `options_en`, `correctIndex` = `correct_index`, `explanation` = `reveal_en`.
2. **Stops.** Question stops are `q-A1`, `q-A2`, `q-B1`, … (`qid` = the code), each followed by its reveal stop `a-…`. Open the poll at the question stop and reveal at the reveal stop. `web/journey.js`'s `question` filter still works, because question stops keep a plain `question` string.
3. **Cap.** Raise `web/controls.js` `last = 21` to 38.
4. **Overlay.** The stage now draws options A–D itself. Drop the duplicate `#choices` list in `web/stage.js` and keep the QR invite.
5. **Secrecy.** Never serve `questions.json`, a full record or `questions.mjs`'s `questions` to a phone. Phones get `studentView(q)`; `revealView(q)` only after the reveal stop. The root server is loopback-only, which keeps the file off phones today; keep it that way if hosting changes.
6. **Tests.** `tests/journey.js` and `tests/journey.test.js` expect 21 stops and the old ids; update them to 38 stops, 11 questions, 4 options each. Until then `room/lesson.js` throws on the new ids (`keys[id]` is undefined), so `npm test` at the root and the Worker build fail on this branch.

**three.js version:**

- This slice vendors **r187** and uses r162+ features (`NeutralToneMapping`, the split `three.core.js` build).
- Phase 1 pins **0.180.0** for its placeholder.
- When they merge, the stage page should load this slice's vendored copy. Its import map is in `index.html`.

## Performance (MacBook Air M4, measured 2026-12-16, all 21 stops and 20 transitions)

These figures were measured on the 21-stop journey. The 33-stop version (same scenes as now) held 60 fps at 4K adaptive on every new stop, measured under load. The 38-stop version with the question cards has **not** been measured: its only run was on battery at 6 %, where Chrome caps at 30 fps. Re-run `npm run capture:perf` on mains power with other apps closed to refresh this table.

`npm run capture:perf`; Chrome headless with the Metal GPU, whose vsync caps it at 60 fps.

| Screen | Internal 3D resolution | Stops and transitions (average fps) | p95 frame time | Single-frame outliers |
|---|---|---|---|---|
| 1920×1080 | 1920×1080 at load; stepped once to 1689×950 (scale 0.88) on entering haemoglobin | 58.3 on the transition where it stepped down; 60 everywhere else | ≤ 18.0 ms | 123 ms (the one resolution step); 34–36 ms once each entering transcription and the fold |
| 4K, adaptive (default) | picked at load: 1982×1115 (scale 0.77) | 59.7–60.2 | ≤ 18.0 ms | 45 ms once entering the final fold; otherwise ≤ 25 ms |

Measured for the direction slice and not re-measured on this branch:

- 4K with a fixed 2560×1440 (`?adaptive=0`): 46–60 fps.
- Native 4K: 24–42 fps.

**Adaptive resolution.** At load, the page times the heaviest phases against the GPU. It
steps the internal render scale down (by ×0.88 each step, floor 0.7) until they fit inside a
frame, all before the first frame is shown. If the live loop still drops below about 54 fps
for a second, the scale steps down once more and stays there. It only ever steps down, so the
picture never pumps; each step costs one dropped frame of about 0.1 s.

- Labels are HTML and stay sharp at native resolution, whatever the internal 3D resolution.
- At rehearsal, press H to see the resolution and scale the venue machine settles on. Then
  lock it with `?adaptive=0&q=<scale>` so the show cannot change mid-flight.
- All shaders compile in a warm-up pass at load, so there are no first-use hitches
  mid-transition.
- The 4K stills in `docs/direction/` and `docs/journey/` are native 4K renders. They show what a stronger GPU
  would produce. On the M4 Air driving a 4K screen, the live picture is upscaled from about
  1080p-class, so it is slightly softer.

## Files

| Path | Contents |
|---|---|
| `src/main.js` | Renderer, loop, world spans, public API, keyboard and mouse backup |
| `content/questions.json` | The 11 approved questions: single source of truth for screen and phones |
| `content/questions.mjs` | Reads and validates the file; `studentView` and `revealView` |
| `src/story.js` | The 38 stops: names, scene positions, timings, where each question is asked; `publicStop` |
| `src/geneticCode.js` | The standard genetic code, for the codon chart |
| `src/director.js` | Reversible playback and presenter view offsets |
| `src/captions.js` | Titles, tags and question cards (with strands and codon-chart figures) for each story position |
| `src/bodyWorld.js` | Human body, vessels and heartbeat (mm units) |
| `src/bloodWorld.js` | Vessel lumen, flow, red cells (µm units) |
| `src/moleculeWorld.js` | Crowd, haemoglobin, haem close-up, sequence, sickle, final fold (Å units) |
| `src/cellWorld.js` | Bone marrow, erythroblast, nucleus, chromatin (µm units) |
| `src/nanoWorld.js` | DNA, nucleosomes, transcription, nuclear pore, ribosome, tRNAs, translation (Å units) |
| `src/dna.js` | Procedural B-DNA / RNA generator (template from 1BNA) and instanced nucleic-acid mesh |
| `src/hemoglobin.js` | Data loader, surface and glass material, ribbons, haem |
| `src/post.js` | Two-world cross-fade, question dimming, bloom, tone mapping, vignette, grain |
| `src/labels.js` | Projected HTML labels with leader lines, title and question cards |
| `src/camera.js` | Scripted pose, presenter offsets, Hermite camera key paths |
| `assets/hemoglobin/` | PDB 2DN1 and derived data; see its `CREDITS.md` |
| `assets/body/` | Reduced BodyParts3D layers; see its `CREDITS.md` (CC BY 4.0, attribution required) |
| `assets/dna/` | 1BNA and RefSeq sources, the measured DNA template and the gene data; see its `CREDITS.md` |
| `assets/machines/` | Stylised polymerase, ribosome, tRNA, pore and histones; see its `CREDITS.md` |
| `tools/build-*.mjs` | Rebuild each asset set: `npm run build:hb`, `build:dna`, `build:machines`, `build:body` (the last one needs the BodyParts3D zip, see `assets/body/CREDITS.md`) |
| `tools/vendor-three.mjs` | Copies the exact three.js files used |
| `tools/serve.mjs` | Offline static server |
| `tools/capture.mjs` | `stills`, `video` and `perf` at chosen resolutions |
| `CREDITS.md` | Every external asset, its licence, and the science references |
