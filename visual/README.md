# Audience view: the haemoglobin journey (Phase 2)

This is the audience ("big screen") view of the whole journey, built to a keynote standard:

**Part 1, from gene to protein:** human body → blood vessels → blood flow → red blood cell → haemoglobin → amino-acid sequence → Griffith's experiment (opening hook) → DNA → transcription (promoter, initiation, elongation, termination) → RNA types → RNA processing → translation (initiation, elongation, termination, polysome) → back to haemoglobin.

**Part 2, practical rehearsal:** one 3D micropipette: its parts, mL and µL, setting the volume, then forward, reverse and repeat modes with liquid moving in and out of the tip.

Everything is 3D stops with labels, never pasted slides.

It doesn't depend on Phase 1 and runs fully offline: three.js is vendored, the assets are local, and type uses the Mac's system font.

```
cd visual
npm install          # only needed for the capture tools; the page itself needs no install
npm run serve        # http://127.0.0.1:8080/
```

Open it in Chrome on the big screen (extended display, never mirrored). **F** toggles fullscreen and **H** shows frame rate and story position (development only; it's off by default).

## The 72 stops

Each stop is a guided position. You can rotate and zoom freely at a stop; **next** flies to the following stop.

There are **11 questions**, all multiple choice (A–D), all approved by Thomas. Each takes two stops at the same picture:

- **Question stop (❓).** The picture freezes and dims; a card shows the question, its options A–D and, for three questions, a figure (the strands, or the mRNA with a full codon chart). Students answer on their phones. The picture's own labels step back so nothing gives the answer away.
- **Reveal stop (✅).** **next** lights the correct option, dims the others and opens the one-line reveal beneath them; figures fill in their answer. The following **next** continues the journey.

| # | Stop | Fly-in | What is on screen |
|---|---|---|---|
| | **Part 1 · From gene to protein** | | |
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
| 13 | Griffith, 1928 | 5.2 s | Opening hook, before the DNA. Two strains of pneumococcus, made in code: smooth S cells in glassy capsules (lethal) and rough R cells without (harmless). Mice are not drawn; the captions give each outcome. |
| 14 | Dead S + live R | 6.4 s | The S cells are heat-killed: their capsules cloud and burst, releasing fragments. Mixed with live R cells, the mice died. |
| 15 | Something passed across. What was it? | 3.6 s | Close on one R cell taking up a fragment and growing a capsule: it has become S. "Something passed across. What was it?" Griffith called it the transforming principle; Avery, MacLeod and McCarty (1944) showed it is DNA, and Hershey and Chase (1952) confirmed it. Then on to the DNA. |
| 16 | Where the instructions live | 6.2 s | Rewind to bone marrow. A young red cell (erythroblast) still has its nucleus; beside it, a mature red cell has none. |
| 17 | DNA | 6.4 s | Into the nucleus, past chromatin, to the β-globin gene leaving its nucleosomes. Labels: Histone proteins (the pink core), DNA wrapped around, β-globin gene. |
| 18–19 | ❓ Q-B1 + ✅ | 1.1 s + 0.8 s | "What characteristics describe a gene?" → D, all of these. |
| 20–21 | ❓ Q-A3 + ✅ | 1.1 s + 0.8 s | Strands figure: template 3′ TAC AAA CCG ATT 5′. "What is the sequence of the opposite DNA strand?" → A, ATG TTT GGC TAA. |
| 22 | Base pairs | 3.8 s | Close-up of the coloured pairs: A–T, C–G. |
| 23–24 | ❓ Q-B2 + ✅ | 4.6 s + 0.8 s | Transcription factors fly in and bind the promoter (CACCC, CCAAT, TATA boxes). → C, transcription factors (the reveal labels them). |
| 25 | Promoter and TATA box | 2.4 s | The real HBB promoter, with factors bound. Labels: promoter, TATA box (CATAAAA at −32 to −26), TATA-binding protein. |
| 26 | Initiation | 4.2 s | The copying enzyme is recruited from above and positioned at the start of the gene by the transcription factors; the DNA opens into a bubble. It is not named yet, so Q-B3 still has an answer to give. |
| 27–28 | ❓ Q-B3 + ✅ | 3.4 s + 0.8 s | RNA polymerase, already positioned at stop 26, copying; frozen mid-copy. → D, RNA polymerase (labelled at the reveal). |
| 29–30 | ❓ Q-B4 + ✅ | 1.1 s + 0.8 s | "What is RNA polymerase synthesizing?" → B, mRNA (labelled at the reveal). |
| 31 | Elongation (transcription) | 2.8 s | RNA polymerase reads the template strand 3′→5′ and builds the RNA 5′→3′. Labels: template strand, RNA. |
| 32 | Transcription | 2.4 s | RNA polymerase copies the gene into mRNA (U replaces T). |
| 33–34 | ❓ Q-B5 + ✅ | 1.1 s + 0.8 s | Strands figure: template strand 3′ TAGCCA 5′, also labelled in the scene. → D, AUCGGU. The callback to Q-A3's option B. |
| 35–36 | ❓ Q-B6 + ✅ | 1.1 s + 0.8 s | "Where does transcription take place in the cell?" → B, nucleus. |
| 37–38 | ❓ Q-A4 + ✅ | 1.1 s + 0.8 s | "Has a protein been made yet?" → B, no: mRNA is only the message. |
| 39 | Many polymerases at once | 3.6 s | Two more polymerases start behind the first; their RNAs are shorter the later they started. |
| 40 | Termination | 3.6 s | Past the end of the gene the transcript (pre-mRNA) is released and the polymerase lets go of the DNA. |
| 41 | DNA and RNA | 5.4 s | A DNA double helix beside an RNA single strand (24 nt of the HBB start). Labels: double strand, single strand, T (thymine), U (uracil) replaces T. |
| 42 | Deoxyribose and ribose | 3.8 s | Ball-and-stick deoxyribose and ribose; the helices step back. Ribose carries –OH on carbon 2′; deoxyribose has only H there. |
| 43 | Three kinds of RNA | 4.6 s | mRNA (messenger: carries the code), tRNA (transfer: brings an amino acid; its anticodon pairs with a codon), rRNA (ribosomal: with proteins forms the ribosome and joins the amino acids). |
| 44 | Pre-mRNA | 4.6 s | The real HBB primary transcript to scale (1 bead = 4 nt): exon 1 (142 nt), intron 1 (130), exon 2 (223), intron 2 (850, looped), exon 3 (263); 1,608 nt. |
| 45 | 5′ cap and poly(A) tail | 4.2 s | A 5′ cap is added, then a poly(A) tail grows at the 3′ end. |
| 46 | Splicing | 6.2 s | snRNPs gather at each intron and assemble into a spliceosome; each intron is cut out as a lariat and the exons are joined. |
| 47 | Mature mRNA | 3.6 s | The lariats leave. Cap · exons 1-2-3 · poly(A) tail: 628 nt plus the tail. |
| 48 | Alternative splicing | 4.6 s | A general four-exon example: one pre-mRNA, two mRNAs (exons 1-2-4 and 1-3-4). The caption says β-globin itself is spliced one way. |
| 49 | Prokaryotes do not process | 5.2 s | A bacterium: no nucleus, a circular chromosome, and ribosomes already translating the mRNA while RNA polymerase is still making it. No cap, tail or splicing. Not to scale. |
| 50 | mRNA leaves the nucleus | 6.4 s | The processed mRNA threads out through a nuclear pore into the cytoplasm. |
| 51 | Translation begins | 5.2 s | The small subunit, carrying the initiator tRNA with Met, binds near the cap and scans the leader (5′ UTR) to AUG. Labels: small subunit, initiator tRNA (Met), AUG start codon. |
| 52 | Ribosome | 3.6 s | The large subunit joins; AUG sits in the P site with its tRNA. |
| 53–54 | ❓ Q-A5 + ✅ | 1.1 s + 0.8 s | Wide card: mRNA 5′ AUG UUU GGC UAA 3′ beside a full codon chart. The reveal highlights the four codons and writes Met, Phe, Gly, Stop under them. → A. |
| 55 | P site and A site | 2.2 s | The E, P and A sites labelled on the ribosome; the next tRNA enters the A site. |
| 56 | Peptide bond | 1.8 s | Met joins Val: rRNA in the large subunit makes the peptide bond (ribozyme). |
| 57 | Elongation (translation) | 6.2 s | tRNAs deliver amino acids codon by codon (Met, Val, His, Leu, Thr, Pro, Glu); the empty tRNA leaves from the E site; the chain grows in the exit tunnel. |
| 58 | Stop codon | 5 s | The real end of HBB: His 146, then UAA in the A site. No tRNA matches it; a release factor (a protein, drawn in its own colour) binds instead. |
| 59 | Release and recycling | 4.6 s | The chain is cut free and leaves the tunnel; the subunits separate to be used again. |
| 60 | Polysome | 5 s | Six ribosomes on one mRNA, 5′ to 3′; the further along, the longer the chain. |
| 61 | DNA → RNA → protein | 8 s | The chain folds into the β chain and assembles into haemoglobin. The central dogma is named only here. |
| | **Part 2 · Practical rehearsal** | | |
| 62 | The micropipette | 5 s | Part 2 opens on one 3D micropipette (a generic 20–200 µL manual model, made in code). It can be rotated and zoomed by gesture or mouse at every Part 2 stop. |
| 63 | Parts of a micropipette | 3.6 s | Labels: plunger, tip ejector, volume adjustment knob, volume indicator, tip (disposable). |
| 64 | Millilitres and microlitres | 3.8 s | Close on the three-digit indicator reading 0 2 0. 1 mL = 1,000 µL; 0 2 0 = 20 µL = 0.020 mL. |
| 65 | Setting the volume | 3.6 s | The knob turns and the wheels roll to 1 5 0 = 150 µL. |
| 66 | Stay inside the range | 3 s | The wheels roll on to 2 5 0: the indicator turns red, "250 µL: outside the range". Then back to 1 0 0 for the demonstrations. |
| 67 | Forward mode · aspirate | 6.4 s | A tube rack with source, destination, glycerol and four small tubes. A plunger gauge beside the pipette shows rest, first stop and second stop. Press to the first stop, dip, release: 100 µL rises into the tip and the source level drops. |
| 68 | Forward mode · dispense | 6.4 s | Tip on the destination wall: first stop, then the second stop blows out the last drop. The tip empties and the tube level rises (100 µL). The used tip is ejected and a fresh one fitted. |
| 69 | Reverse mode · aspirate | 6.4 s | Glycerol (viscous): press to the second stop, dip, release slowly: the set volume plus extra is drawn in. |
| 70 | Reverse mode · dispense | 6 s | Press to the first stop only: 100 µL leaves and a residue stays in the tip, discarded with it. |
| 71 | Repeat mode · aspirate once | 5.6 s | Set the aliquot to 0 2 5. Press to the second stop, dip, release: one fill. |
| 72 | Repeat mode · dispense aliquots | 8 s | One plunger step per small tube: four equal 25 µL aliquots from that one fill; the residue stays in the tip. |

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

Every visual parameter is a pure function of one story position `S` (0–71), so reverse playback is exact and frames can be captured deterministically. Most question stops share their scene with the stop before them, so only the card and the freeze change. Q-B2 and Q-B3 have scenes of their own: the factors binding, and transcription frozen mid-copy.

Science guardrails:

- In human cells, transcription is shown **only** inside the erythroblast in bone marrow (stop 16 onwards). A circulating red cell has no nucleus, and the page never shows DNA or RNA inside one. The one other transcription scene is the bacterium at stop 49.
- Griffith (1928) is credited only with showing that *something* transforms R into S. That it is DNA is credited to Avery, MacLeod and McCarty (1944) and Hershey and Chase (1952), on screen.
- The TATA box is described as a sequence within *some* promoters, recognised by TATA-binding protein; the transcription factors recruit and position RNA polymerase (they do not form a pocket for it).
- The release factor is a protein, labelled so, and no tRNA binds the stop codon.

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

- Phase 1 sign conventions are mapped for you. Stage is 1-based (1–72) and clamped to the 72 stops.
- **A stage change animates only the leg to that stage.** Re-sending the same state, which Phase 1 does continuously, never moves anything. A jump of several stages cuts to the neighbouring stop and flies the last leg.
- **Codex: `web/controls.js` caps the stage at 21 (`last = 21`). It must be raised to 72. Phase 2 does not touch `web/`, `room/` or `server.js`.**
- Question and reveal stops are ordinary stages: advance from a question to reveal its answer. Their freeze is built in, separate from Phase 1's `frozen`.
- View changes ease with a ~110 ms time constant, so a home/reset or stage change never snaps.
- A stage change triggers the fly-to.
- `frozen` pauses ambient motion (flowing cells, camera drift).
- **`pipette` (Part 2, from Codex's presenter):** `{ mode: 'forward'|'reverse'|'repeat', plunger: 0|1|2, volumeUL: 20.0–200.0 in 0.2 steps, indicator, tenths }`. Once a state carries it, the stage draws the instrument from it and nothing scripted moves the instrument: the plunger eases to rest, first or second stop; the three wheels and the separate tenths window roll to `volumeUL`; the mode sets the titles, instructions, tubes and plunger strokes; the liquid follows the plunger's travel (drawn in when released in the source, pushed out when pressed at the destination). Malformed or out-of-range values are ignored and the last good value stays. Without it (the page on its own) Part 2 plays the scripted demonstration. `state().pipette` reports the live values the stage is drawing, including the liquid in the tip and in each tube.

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
3. **Cap.** Raise `web/controls.js` `last = 21` to 72.
4. **Overlay.** The stage now draws options A–D itself. Drop the duplicate `#choices` list in `web/stage.js` and keep the QR invite.
5. **Secrecy.** Never serve `questions.json`, a full record or `questions.mjs`'s `questions` to a phone. Phones get `studentView(q)`; `revealView(q)` only after the reveal stop. The root server is loopback-only, which keeps the file off phones today; keep it that way if hosting changes.
6. **Tests.** `tests/journey.js` and `tests/journey.test.js` expect 21 stops and the old ids; update them to 72 stops, 11 questions, 4 options each, and the new stop ids. Until then `room/lesson.js` throws on the new ids (`keys[id]` is undefined), so `npm test` at the root and the Worker build fail on this branch.
7. **Two parts.** Every public stop (and every `presentation:stop` event) now carries `part`: 1 for the theory, 2 for the micropipette rehearsal, so the presenter screen can show which part is on. Part 2 starts at stage 62 (`part-2`). The 11 question and reveal stops keep their ids; 34 scene stops are new (listed above). No question is asked in Part 2.
8. **Live P200.** The stage binds every field of `state.pipette` (above). Codex's `tests/parts.js` passes against it; an end-to-end run through the presenter is recorded in [docs/journey/JOURNEY.md](../docs/journey/JOURNEY.md#live-p200-thomass-gestures-drive-the-pipette-new-for-retest). Nothing needs changing on the presenter side; the INTEGRATION.md line "Claude still needs to bind the live fields" can be updated.

**three.js version:**

- This slice vendors **r187** and uses r162+ features (`NeutralToneMapping`, the split `three.core.js` build).
- Phase 1 pins **0.180.0** for its placeholder.
- When they merge, the stage page should load this slice's vendored copy. Its import map is in `index.html`.

## Performance (MacBook Air M4, mains power)

**72-stop two-part lesson (measured 2026-12-17, 4K adaptive, all 72 stops and 71 transitions):** 59.3–60.3 fps average everywhere; worst p95 frame 18.3 ms. The internal resolution started at 2252×1267 (scale 0.88), stepped to 0.77 on the way into the Q-A3 reveal and to 0.70 (1791×1007, the floor) on the way into the Q-B6 reveal; those two steps cost one frame each (86.9 ms, 50.7 ms). Other single frames were at most 51.9 ms. Part 2 held 59.8–60.2 fps. With live pipette state streaming in through `applyState` (plunger cycling every 0.45 s, volume changing), every Part 2 stop held 60.0–60.1 fps, worst frame 21.1 ms.

**38-stop version of PR #8 (re-measured 2026-12-17, 4K adaptive):** 58.9–60.2 fps; worst p95 18.1 ms; the same two resolution steps, down to 0.70 (1791×1007), cost 66.0 ms and 113.5 ms once each.

The table below is the original 21-stop measurement (2026-12-16), kept for the 1080p figures.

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
| `src/story.js` | The 72 stops in two parts: `CHAPTERS` (which world shows which stretch of the story), names, scene positions, timings, where each question is asked; `publicStop` (now with `part`) |
| `src/geneticCode.js` | The standard genetic code, for the codon chart |
| `src/director.js` | Reversible playback and presenter view offsets |
| `src/captions.js` | Titles, tags and question cards (with strands and codon-chart figures) for each story position |
| `src/bodyWorld.js` | Human body, vessels and heartbeat (mm units) |
| `src/bloodWorld.js` | Vessel lumen, flow, red cells (µm units) |
| `src/moleculeWorld.js` | Crowd, haemoglobin, haem close-up, sequence, sickle, final fold (Å units) |
| `src/cellWorld.js` | Bone marrow, erythroblast, nucleus, chromatin (µm units) |
| `src/nanoWorld.js` | DNA, nucleosomes, promoter and TATA box, transcription (initiation, elongation, several polymerases, termination), nuclear pore, scanning, ribosome sites, tRNAs, translation (Å units) |
| `src/griffithWorld.js` | Griffith's experiment: S and R pneumococci, heat-killing, transformation (µm units). Also exports the round point sprite used by the other new worlds |
| `src/rnaWorld.js` | DNA vs RNA strands and sugars, the three RNA types, pre-mRNA processing to scale (cap, tail, spliceosome, lariats), alternative splicing, a prokaryote (Å units) |
| `src/termWorld.js` | Stop codon, release factor, ribosome recycling, polysome (Å units) |
| `src/pipetteWorld.js` | Part 2: the micropipette, its working volume indicator, plunger gauge, tips, tubes and rack, the keyframed forward, reverse and repeat demonstrations, and the live instrument driven by the presenter's `state.pipette` (mm units) |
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
