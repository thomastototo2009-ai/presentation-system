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

## The 33 stops

Each stop is a guided position. You can rotate and zoom freely at a stop; **next** flies to the following stop.

Two kinds of stop hold the picture still and dim it:

- **Open question** (❓, 5 stops). An English question card appears. **next** reveals the answer by flying on to the stop that shows it.
- **Checkpoint** (☑️, 6 stops, in the transcription section). The card shows the question with lettered options, for students to answer on their phones. It is followed by a **reveal stop** (✅): **next** lights the correct option and shows a one-line explanation, and the following **next** continues. While a checkpoint card is up, the picture's own labels are hidden, so nothing gives the answer away.

| # | Stop | Fly-in | What is on screen |
|---|---|---|---|
| 1 | The human body | — | Whole glass human from BodyParts3D: arteries, veins, beating heart, skeleton. |
| 2 | Blood vessels | 4.6 s | Fly in to the chest and arm. Arterial tree with a pulse wave from the heart. |
| 3 | Blood flow | 5.6 s | Dive into the radial artery and glide down the lumen. Red cells stream past (Poiseuille profile). |
| 4 | Red blood cell | 4.4 s | Match one cell's speed. Biconcave shape (Evans–Fung). |
| 5 | ❓ Question | 1.1 s | "What inside a red blood cell carries the oxygen?" |
| 6 | Haemoglobin | 6.2 s | Dive through the membrane into the crowd; one real 2DN1 tetramer. |
| 7 | Oxygen binding | 3.8 s | Glass surfaces; haem, Fe²⁺, O₂. |
| 8 | Amino-acid sequence | 5.8 s | The β chain unspools into 146 beads. |
| 9 | ❓ Question | 1.1 s | "What if one amino acid in this chain were wrong?" |
| 10 | One wrong amino acid | 3.4 s | Bead 6 turns amber: Glu → Val, sickle-cell haemoglobin; GAG → GTG. |
| 11 | Where the instructions live | 7.4 s | Rewind to bone marrow. A young red cell (erythroblast) still has its nucleus; beside it, a mature red cell has none. |
| 12 | DNA | 6.4 s | Into the nucleus, past chromatin, to the β-globin gene leaving its nucleosomes. |
| 13–14 | ☑️ Checkpoint 1 + ✅ reveal | 1.1 s + 0.8 s | "What characteristics describe a gene?" → D, all of these. |
| 15 | ❓ Question | 1.1 s | "One strand reads A T G G T G. What does the other strand read?" |
| 16 | Base pairs | 3.8 s | Close-up of the coloured pairs: A–T, C–G. Answer: TACCAC. |
| 17–18 | ☑️ Checkpoint 2 + ✅ reveal | 4.6 s + 0.8 s | Transcription factors fly in and bind the promoter (CACCC, CCAAT, TATA boxes). "What are the factors binding to the start of the gene called?" → C, transcription factors. |
| 19–20 | ☑️ Checkpoint 3 + ✅ reveal | 5.2 s + 0.8 s | RNA polymerase lands and starts copying; frozen mid-copy. "What is the molecule unzipping the DNA and copying one strand?" → D, RNA polymerase. |
| 21–22 | ☑️ Checkpoint 4 + ✅ reveal | 1.1 s + 0.8 s | "What is RNA polymerase synthesizing?" → mRNA. |
| 23 | Transcription | 3.2 s | RNA polymerase copies the gene into mRNA (U replaces T). |
| 24–25 | ☑️ Checkpoint 5 + ✅ reveal | 1.1 s + 0.8 s | Template strand 3′ TAGCCA 5′: "what is the mRNA sequence?" → D, AUCGGU. |
| 26–27 | ☑️ Checkpoint 6 + ✅ reveal | 1.1 s + 0.8 s | "Where does transcription take place in the cell?" → B, nucleus. |
| 28 | ❓ Question | 1.1 s | "Has a protein been made yet?" |
| 29 | mRNA leaves the nucleus | 6.4 s | "Not yet": the mRNA threads out through a nuclear pore into the cytoplasm. |
| 30 | Ribosome | 5.6 s | The two subunits assemble on the mRNA; codon AUG sits in the P site with its tRNA. |
| 31 | ❓ Question | 1.1 s | "The first codon is AUG. Which amino acid does it bring?" |
| 32 | Translation | 6.6 s | AUG = Met. tRNAs deliver amino acids codon by codon; the chain grows in the exit tunnel. |
| 33 | DNA → RNA → protein | 8.0 s | The chain folds into the β chain and assembles into haemoglobin. The central dogma is named only here. |

The checkpoint questions, options and explanations live in `src/story.js` (`CHECKPOINTS`). They are adapted from HHMI BioInteractive under CC BY-NC-SA 4.0; see `CREDITS.md`.

**previous** replays the same path backwards at 1.8× speed.

**One input = one stop.** A fly-to only ever covers one leg, between two adjacent stops, and then holds at the stop indefinitely; nothing advances on its own.

- **Held keys and quick presses.** A held key's auto-repeat is ignored. Extra presses in the same direction during a fly-to are ignored, not queued.
- **Interrupting a fly-to.** Only an explicit opposite input interrupts it, and the journey returns to the stop it left.
- **Jumps.** For Home, End or a non-adjacent stage, the page cuts to the neighbouring stop and flies only the last leg.
- **Test.** `npm run test:advance` checks all of this in Chrome. Each stop is held for 10 s, forward and back, by keyboard and by `applyState`. Use `--quick` for 1 s holds.

Every visual parameter is a pure function of one story position `S` (0–32), so reverse playback is exact and frames can be captured deterministically. Most question stops share their scene with the stop before them, so only the card and the freeze change. Checkpoints 2 and 3 have scenes of their own: the factors binding, and transcription frozen mid-copy.

Science guardrail: transcription is shown **only** inside the erythroblast in bone marrow (stop 11 onwards). A circulating red cell has no nucleus, and the page never shows DNA or RNA inside one.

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

- Phase 1 sign conventions are mapped for you. Stage is 1-based (1–33) and clamped to the 33 stops.
- **A stage change animates only the leg to that stage.** Re-sending the same state, which Phase 1 does continuously, never moves anything. A jump of several stages cuts to the neighbouring stop and flies the last leg.
- **Codex: Phase 1 caps the stage at 11 (`web/controls.js`, `last = 11`). It must be raised to 33 for the whole journey. Phase 2 does not touch Phase 1.**
- Question, checkpoint and reveal stops are ordinary stages: advance past one to reveal its answer. Their freeze is built in, separate from Phase 1's `frozen`.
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
| `setFrozen(bool)`, `state()` | `state()` returns `{stop, id, name, question, reveal, s, transitioning, frozen}`. |
| `renderInfo()` | Returns `{width, height, scale}`, the internal 3D resolution. |

- An event fires on arrival at a stop: `presentation:stop` with detail `{index, id, name, question?, checkpoint?, reveal?}`. `question` holds an open question's text. `checkpoint` holds `{question, options, correct, explain}`, which a phone-poll integration could use. `reveal` names the checkpoint being answered.
- Rotate, zoom and pan are ignored during a fly-to. The fly-to always starts from wherever the presenter left the view.

**three.js version:**

- This slice vendors **r187** and uses r162+ features (`NeutralToneMapping`, the split `three.core.js` build).
- Phase 1 pins **0.180.0** for its placeholder.
- When they merge, the stage page should load this slice's vendored copy. Its import map is in `index.html`.

## Performance (MacBook Air M4, measured 2026-12-16, all 21 stops and 20 transitions)

These figures were measured on the 21-stop journey, before the checkpoints. On the 33-stop version, perf was measured while other apps were busy (load average about 18). Every new checkpoint stop and every transition into one held 60 fps at 4K adaptive (p95 ≤ 17.9 ms). Re-run `npm run capture:perf` with other apps closed to refresh this table.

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
| `src/story.js` | The 33 stops: names, scene positions, timings, question and checkpoint texts |
| `src/director.js` | Reversible playback and presenter view offsets |
| `src/captions.js` | Titles, tags and question cards for each story position |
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
