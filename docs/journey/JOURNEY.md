# Phase 2 full journey: human body → haemoglobin → DNA → RNA → protein

**Approved by Thomas on 16 December 2026 and merged into `main` through PR #6.** It was built on branch `phase2/full-journey`.

**New, for Thomas to retest: the approved question set** (branch `phase2/transcription-checkpoints`, PR #8, not merged). All 11 questions are multiple choice (A–D) and are read from one shared file, `visual/content/questions.json`. See [Questions](#questions-approved-set-for-retest) below. With them, the journey has **38 stops**. **Newest, stacked on it: the [two-part lesson](#two-part-lesson-new-for-thomas-to-retest)** (branch `phase2/two-part-lesson`, not merged), which grows it to **72 stops**.

It extends the approved red blood cell → haemoglobin direction in both directions:

- **Front:** a whole 3D human, then the blood vessels, then blood flow, joining the existing red blood cell stop.
- **Back:** from the β-chain sequence to where the instructions live, then DNA, transcription and translation, closing the loop back to haemoglobin.

```
cd visual && npm run serve      # then open http://127.0.0.1:8080/ on the big screen
```

**F** fullscreen · **→** next (also reveals a question's answer) · **←** back · **Home/End** first/last stop. More detail is in [visual/README.md](../../visual/README.md).

## Two-part lesson (new, for Thomas to retest)

**Branch `phase2/two-part-lesson`, stacked on PR #8. Not merged; it waits for Thomas's retest.** The journey becomes a full two-part lesson of **72 stops**. The 38 stops of PR #8 are all kept, with their ids, questions and visual language; 34 scene stops are added (🆕 in the [table below](#stops)). Everything new is a 3D stop with labels; nothing is a pasted slide. English only, offline, `applyState` unchanged.

### Audit first: what PR #8 already covered

| Asked for | Already in PR #8 | Built now |
|---|---|---|
| Griffith hook | — | 3 short stops before the DNA: S and R strains, heat-killed S + live R, "Something passed across. What was it?" |
| Promoter and TATA box | Factors bound at the real HBB promoter boxes, unlabelled (Q-B2) | Labels: promoter, TATA box (CATAAAA), TATA-binding protein; TATA box described as a sequence within *some* promoters |
| Factors recruit and position RNA polymerase | Polymerase landed beside the factors | It is now recruited from above and positioned by them (no "pocket"); "Initiation" stop |
| Initiation / elongation / termination | Landing and copying, unnamed | Three named stops; at termination the transcript is released and the polymerase lets go |
| Several polymerases at once | — | Two more polymerases start behind the first, with shorter RNAs |
| DNA vs RNA | "U replaces T" | Double helix vs single strand, T vs U, ball-and-stick deoxyribose vs ribose |
| mRNA, rRNA, tRNA | mRNA, ribosome and tRNAs shown, not as RNA types | One stop: each type, its structure and job |
| Processing | — (the exported mRNA was already the spliced one) | Pre-mRNA to scale from the real HBB gene, 5′ cap, poly(A) tail, snRNPs → spliceosome, introns out as lariats, exons joined, mature mRNA, alternative splicing, export |
| Prokaryotes do not process | — | A bacterium translating its mRNA while it is still being made |
| Translation initiation | Ribosome assembled on the mRNA with Met-tRNA in the P site | Small subunit with initiator tRNA (Met) scans the leader (5′ UTR) to AUG, then the large subunit joins |
| P site, A site, peptide bond | 7 elongation cycles | E, P and A sites labelled; peptide bond made by rRNA (ribozyme) |
| Stop codon, release factor, recycling, polysome | — | Real HBB end (His 146, UAA); release factor (a protein, no tRNA binds); chain released; subunits separate; polysome of 6 ribosomes |
| **Part 2: micropipette** | — | 11 stops: one 3D micropipette (rotatable and zoomable by gesture at every stop), parts, units, indicator, range, forward, reverse and repeat modes |

### Part 2: the micropipette

- **One hero object.** A generic manual 20–200 µL air-displacement micropipette, made in code: plunger, tip ejector, volume adjustment knob, a working three-wheel volume indicator, a disposable tip. Presenter rotate, zoom and pan work at every Part 2 stop, as everywhere else.
- **Units.** 1 mL = 1,000 µL; the indicator reads left to right, 0 2 0 = 20 µL = 0.020 mL; set to 1 5 0 = 150 µL.
- **Range.** The wheels roll to 2 5 0 and turn red: "250 µL: outside the range". Then back to 1 0 0.
- **Liquid visibly moves in every mode.** A plunger gauge beside the pipette shows rest, first stop and second stop; the tip fills and empties and the tube levels change with it:
  - **Forward:** first stop, dip, release (100 µL in); first stop then second stop to blow out (all 100 µL out). Tip ejected, fresh tip fitted.
  - **Reverse** (glycerol, viscous): second stop, dip, release (100 µL plus extra in); first stop only (exactly 100 µL out); the residue stays in the tip and is discarded with it.
  - **Repeat:** set 0 2 5; one fill; then one plunger step per tube, four equal 25 µL aliquots; the residue stays in the tip.

### How it is built

- The story is now cut into **chapters**: each world shows one stretch of the story in its own local time. Two worlds are reused for a second stretch: the nano world (export to the ribosome) and the molecule world (the final fold).
- Four new worlds: `griffithWorld.js`, `rnaWorld.js`, `termWorld.js`, `pipetteWorld.js`. Like every world, each draws a pure function of story position, so reverse playback stays exact and every frame is deterministic.
- The nano world gained the promoter labels, recruitment, the trailing polymerases, termination, scanning and the ribosome sites.
- Public stops carry a new `part` field (1 or 2).

### Checks on this branch

- **Questions file:** `npm run test:questions`, 9 of 9 passed.
- **Advance test:** all passed across the 72 stops; see [the results below](#advance-test-72-stops).
- **Stills:** all 72 stops at 1080p and 4K, plus 46 in-between frames (the new ones show the Griffith transformation, recruitment, the polymerase trail, splicing, the release factor cutting the chain, the subunits splitting, the volume dial and liquid moving in each pipette mode). All were reviewed in four rounds of contact sheets; labels were moved wherever they clipped or overlapped.
- **Performance (mains power, 17 December, `npm run capture:perf` at 4K adaptive, all 72 stops and 71 transitions):** 59.3–60.3 fps average on every stop and transition; worst p95 frame 18.3 ms. Internal resolution started at 2252×1267 (scale 0.88) and stepped down twice, on the way into the Q-A3 reveal (to 0.77) and into the Q-B6 reveal (to 0.70, the floor, 1791×1007); each step costs one long frame (86.9 ms and 50.7 ms). Other single frames were at most 51.9 ms. All of Part 2 held 59.8–60.2 fps. With live pipette state streaming in (plunger cycling every 0.45 s, volume nudged), every Part 2 stop held 60.0–60.1 fps, worst frame 21.1 ms.
- **Root `npm test`** still fails in `tests/journey.test.js`, as on PR #8, until Codex updates the room for the new stops.

### Advance test (72 stops)

`npm run test:advance` with 3 s holds (10 s on PR #8; the shorter hold keeps a 72-stop run under an hour), Chrome on the M4, real key events. **All passed.**

- **Keyboard:** next once per stop 1 → 72, then previous back to 1: 142 of 142 landed on the adjacent stop and stayed still.
- **Held key, three quick presses, mid-flight reversal:** each moved exactly one stop or returned to the stop it left.
- **`applyState`:** 142 single stage changes, each re-sent 10 times: each landed on the adjacent stop only. A jump from stage 4 to 9 cut to 8 and flew 8 → 9 only.
- **Secrecy:** `window.presentation.stops` holds student views only; no answer in the page before any of the 11 reveals.
- **One test fix.** The test kept its keyboard tab rendering while it opened a second full scene for `applyState`. With nine worlds, Chrome closed the tab, twice. The test now closes each tab before opening the next. The page itself does not leak: three full walks of all 72 stops (about 25 minutes) kept the JS heap at 53–78 MB and the GPU process at 56–87 MB, with no errors.

### Needs your judgement (two-part lesson)

1. **Repeat mode.** Built as you specified: aspirate once, then dispense repeated aliquots with one plunger step each. That is how a repeater or electronic multi-dispense pipette works. On a plain manual pipette, "repetitive pipetting" usually means re-aspirating for each aliquot, with the plunger at the first stop between them. Which does your lab teach?
2. **The indicator convention.** The pipette is a 20–200 µL model whose indicator shows µL directly (0 2 0 = 20 µL). Some models read in other steps; confirm against the pipettes your students will use.
3. **Griffith without mice.** The bacteria are drawn; the mice are not (the captions state each outcome). Add simple mice, or keep it microscopic?
4. **Compressed and not to scale.** Termination happens just past the gene; the polysome and the bacterium are not to scale; the poly(A) tail is drawn as 160 nt.
5. **Alternative splicing** uses a general four-exon example, and the caption says β-globin itself is spliced one way. Is that clear enough?
6. **Length.** 72 stops instead of 38. Without talking, the forward run is 4 min 19 s of motion (Part 1: 3 min 21 s; Part 2: 58 s), before any talking or answering time. Is the pace right for one lesson, or should Part 2 be shown separately?
7. **Two titles read "Elongation"**, one for transcription (stop 31) and one for translation (stop 57); each subtitle says which. Keep, or prefix them?

## Live P200: Thomas's gestures drive the pipette (new, for retest)

**Same branch, `phase2/two-part-lesson`. Not merged; waits for Thomas's retest.** Codex's presenter (integration/journey-rooms-38, commit 4fabd1f) sends the instrument at every Part 2 stop as `state.pipette` = `{mode, plunger, volumeUL, indicator, tenths}`. The stage now draws the pipette from those values. **Once the presenter has sent them, nothing scripted moves the instrument.** Only the page opened on its own still plays the scripted demonstration.

| Live value | On the stage |
|---|---|
| `plunger` 0, 1, 2 | The button eases down to rest, the first stop or the second stop (about 0.2 s, no jumps); the gauge beside the nozzle shows the same depth. |
| `volumeUL` (20.0–200.0, 0.2 steps) | The three wheels roll to hundreds, tens and ones; the **tenths** roll in their own small window below (red digits, decimal point), each wheel the shorter way round. The knob turns with the volume. 20.2 µL reads **020 + .2**; 21.0 µL reads **021 + .0**. |
| `mode` | The demonstration titles, plunger instructions and stop labels follow it (Forward / Reverse / Repeat), and so do the tubes: glycerol for reverse, the four small tubes for repeat. A mode change fits a fresh tip; the spent one falls with whatever is left in it. |
| Liquid | Not scripted: it follows the plunger's travel. Released in the source, the tip draws in what the stroke displaces (first stop = the set volume; past it, 30 % extra; in repeat mode one fill holds up to four aliquots, at most 200 µL plus the extra). Pressed at the destination, it pushes liquid out into the tube. Both levels change with it, and the labels give the amounts. |

- **Out-of-range settings are refused by the presenter** and never reach the stage; the stage also ignores any malformed or out-of-range value and keeps the last good one.
- **Where the tip is** (source or destination) still comes from the stop, so the journey, camera and one-input-one-stop are unchanged. Going back from a destination to a source fits a fresh tip, as in the lab.
- The instrument runs on real time, so it keeps answering while the scene is frozen.
- **Part 1, navigation and the questions are untouched.** Questions still come only from `visual/content/questions.json`.

**Checks (17 December, M4, headless Chrome with the Metal GPU):**

- **Codex's own test** `node --env-file=.env.parts tests/parts.js` against this draft, on Codex's 4fabd1f and again on 341bbe4: PASS. 72 stops; Part 2 at 62; rotate, zoom, modes, volume and plunger delivered; no external requests or page errors.
- **End to end through Codex's presenter** (start:parts setup, real stage popup at 1920×1080, synthetic hand landmarks through the real gesture pipeline):
  - **Rehearse P200 controls** (stage closed): rest, first and second stop; all three modes; 20.2 µL shows 020 + .2; 21.0 µL shows 021 + .0; 250 and 19.8 µL refused, still 21.0 µL.
  - **On the stage:** gesture rotate and zoom (yaw 1.08, scale 1.23); the gesture plunger reached the first and second stop; 20.2 and 21.0 µL on the indicator; 250 µL refused and the stage stayed at 021 + .0.
  - **Forward** at 100 µL: 100.0 µL drawn, all 100.0 µL delivered, blow-out with an empty tip.
  - **Reverse:** 130.0 µL drawn, 100.0 µL delivered, 30.0 µL residue.
  - **Repeat** at 25 µL: one fill of 107.5 µL, four 25.0 µL aliquots, 7.5 µL residue. Switching modes at a stop moved the tip and fitted a fresh one.
  - No external requests and no page errors.
- `npm run test:questions` 9 of 9; `npm run test:advance --quick` all passed after the change.
- **Frame rate, live:** 60.0–60.1 fps at all 11 Part 2 stops at 4K adaptive while the plunger cycled through both stops every 0.45 s and the volume moved; worst single frame 21.1 ms.
- **Not tested:** a real camera and hands, the real extended display, and Friday voice commands driving the plunger (Codex's tests cover those on the presenter side).

**Stills** (stage, 1920×1080): [rotated and zoomed](live-pipette/02-rotated-zoomed.jpg) · [gesture: first stop](live-pipette/03-gesture-first-stop.jpg) · [gesture: second stop](live-pipette/04-gesture-second-stop.jpg) · [020 + .2](live-pipette/05-units-020-.2.jpg) · [021 + .0](live-pipette/06-units-021-.0.jpg) · [250 refused, still 021 + .0](live-pipette/07-units-250-refused.jpg) · [forward: drawn](live-pipette/09-forward-aspirated.jpg) · [forward: first stop](live-pipette/10-forward-first-stop.jpg) · [forward: blow-out](live-pipette/11-forward-blow-out.jpg) · [reverse: drawn](live-pipette/12-reverse-aspirated.jpg) · [reverse: residue](live-pipette/13-reverse-residue.jpg) · [repeat: one fill](live-pipette/14-repeat-one-fill.jpg) · [repeat: four aliquots](live-pipette/15-repeat-four-aliquots.jpg) · [mode switched at a stop](live-pipette/16-switched-to-reverse.jpg) · [presenter: rehearsal refusing 19.8 µL](live-pipette/presenter-rehearsal-refused.png)

**Needs your judgement (live P200):**

1. **The extra past the first stop** is drawn as 30 % of the set volume, so the reverse-mode residue is easy to see. Real pipettes vary; is that acceptable for teaching?
2. **Repeat mode, live:** one fill (second stop, release) holds up to four aliquots, then each press to the first stop delivers one aliquot and moves to the next tube. This is still the repeater interpretation from your spec; see item 1 of the two-part judgement list.
3. **The tenths window** sits under the ones digit, in red. Codex's presenter shows the same split (021 + .0).

## Stage advance (fix after Thomas's first review)

Thomas found that one press of **next** made the animation keep flying through the stops to the end.

**Cause.** Two things combined:

- A held key auto-repeats.
- Every press during a 4–8 s fly-to moved the target one stop further.

Together they chained the journey on to the end.

**Fix: one input = exactly one stop, then the page holds there indefinitely.**

- **Key repeat** is ignored.
- **Extra presses during a fly-to** are ignored in the same direction, not queued.
- **Interrupting a fly-to** takes an explicit opposite input, which returns to the stop it left.
- **Phase 1 `applyState` stage changes** animate only the leg to that stage. Identical re-sent states never move anything.
- **Jumps** of several stages cut to the neighbouring stop and fly only the last leg.

**Test: `npm run test:advance`.** Results from this branch, run in Chrome on the M4 with real key events. **All passed.**

| Case | Result |
|---|---|
| → once per stop, from stop 1 to 21, then ← back to stop 1. Each stop waits 10 s and must not move. | 40 of 40: each press landed on the adjacent stop, never flew past it, and stayed still for 10 s |
| Hold → for 1.5 s (auto-repeat), from stop 3 | exactly one stop |
| Three presses of PageDown within 0.6 s, from stop 6 | exactly one stop |
| → then ← mid-flight | returns to the stop it left |
| 40 single `applyState` stage changes, each re-sent 10 times, each held for 10 s | each lands on the adjacent stop only |
| `applyState` jump from stage 4 to 9 | cuts to 8, flies 8 → 9 only |

**Thomas retested it on 16 December 2026:** works, one press = one stop.

## Video

[journey-1920x1080.mp4](journey-1920x1080.mp4) plays all **72 stops** of the two-part lesson forward in 7 min 23 s, including all 11 questions and their reveals and the whole of Part 2. It is 1080p, 30 fps, deterministic frames, with a 2.5 s hold at each stop and 4 s at the end. It is compressed to 37 MB for the repo (CRF 30); a higher-quality render (CRF 18, about 500 MB) can be regenerated with `npm run capture:video`. The 38-stop video of PR #8 is replaced on this branch.

## Stops

Markers:

- ❓ a question: the picture freezes and dims; the card shows the question, options A–D and, for Q-A3, Q-B5 and Q-A5, a figure. Students answer on their phones.
- ✅ its reveal: **next** lights the correct option and opens the reveal line beneath; the following **next** continues the journey.

Stills are named by stop id (`stop-<id>`, `fly-<stop>-<moment>`), so inserting stops does not rename them. 🆕 marks a stop added for the two-part lesson. A few in-between frames from PR #8 were renamed or dropped because stops were inserted in front of them (for example the polymerase now lands at Initiation, so that frame is `fly-initiation-polymerase-lands`).

| # | Stop | 1080p | 4K | In-between frames |
|---|---|---|---|---|
| | **Part 1 · From gene to protein (theory)** | | | |
| 1 | The human body | [still](stop-human-1920x1080.jpg) | [4K](stop-human-3840x2160.jpg) |  |
| 2 | Blood vessels | [still](stop-vessels-1920x1080.jpg) | [4K](stop-vessels-3840x2160.jpg) | [to arm](fly-vessels-to-arm-1920x1080.jpg) |
| 3 | Blood flow | [still](stop-blood-flow-1920x1080.jpg) | [4K](stop-blood-flow-3840x2160.jpg) | [dive](fly-blood-flow-dive-1920x1080.jpg) · [lumen](fly-blood-flow-lumen-1920x1080.jpg) |
| 4 | Red blood cell | [still](stop-red-blood-cell-1920x1080.jpg) | [4K](stop-red-blood-cell-3840x2160.jpg) | [to cell](fly-red-blood-cell-to-cell-1920x1080.jpg) |
| 5 | **❓ Q-A1** "What inside a red blood cell grabs hold of oxygen?" | [still](stop-q-A1-1920x1080.jpg) | [4K](stop-q-A1-3840x2160.jpg) |  |
| 6 | **✅ Q-A1**: C · A protein | [still](stop-a-A1-1920x1080.jpg) | [4K](stop-a-A1-3840x2160.jpg) |  |
| 7 | Haemoglobin | [still](stop-haemoglobin-1920x1080.jpg) | [4K](stop-haemoglobin-3840x2160.jpg) | [dive](fly-haemoglobin-dive-1920x1080.jpg) · [membrane](fly-haemoglobin-membrane-1920x1080.jpg) · [crowd](fly-haemoglobin-crowd-1920x1080.jpg) · [arrive](fly-haemoglobin-arrive-1920x1080.jpg) |
| 8 | Oxygen binding | [still](stop-haem-o2-1920x1080.jpg) | [4K](stop-haem-o2-3840x2160.jpg) | [reveal](fly-haem-o2-reveal-1920x1080.jpg) |
| 9 | Amino-acid sequence | [still](stop-sequence-1920x1080.jpg) | [4K](stop-sequence-3840x2160.jpg) | [unspool](fly-sequence-unspool-1920x1080.jpg) |
| 10 | **❓ Q-A2** "Haemoglobin's beta chain has 146 amino acids. If just one is wrong, what can happen?" | [still](stop-q-A2-1920x1080.jpg) | [4K](stop-q-A2-3840x2160.jpg) |  |
| 11 | **✅ Q-A2**: C · The protein's shape and function can change, sometimes seriously | [still](stop-a-A2-1920x1080.jpg) | [4K](stop-a-A2-3840x2160.jpg) |  |
| 12 | One wrong amino acid | [still](stop-sickle-1920x1080.jpg) | [4K](stop-sickle-3840x2160.jpg) |  |
| 13 | Griffith, 1928 🆕 | [still](stop-griffith-1920x1080.jpg) | [4K](stop-griffith-3840x2160.jpg) | [to bacteria](fly-griffith-to-bacteria-1920x1080.jpg) |
| 14 | Dead S + live R 🆕 | [still](stop-griffith-mix-1920x1080.jpg) | [4K](stop-griffith-mix-3840x2160.jpg) | [heat](fly-griffith-mix-heat-1920x1080.jpg) |
| 15 | Something passed across. What was it? 🆕 | [still](stop-griffith-question-1920x1080.jpg) | [4K](stop-griffith-question-3840x2160.jpg) | [transform](fly-griffith-question-transform-1920x1080.jpg) |
| 16 | Where the instructions live | [still](stop-erythroblast-1920x1080.jpg) | [4K](stop-erythroblast-3840x2160.jpg) | [rewind](fly-erythroblast-rewind-1920x1080.jpg) · [rewind2](fly-erythroblast-rewind2-1920x1080.jpg) · [marrow](fly-erythroblast-marrow-1920x1080.jpg) |
| 17 | DNA | [still](stop-dna-1920x1080.jpg) | [4K](stop-dna-3840x2160.jpg) | [into nucleus](fly-dna-into-nucleus-1920x1080.jpg) · [chromatin](fly-dna-chromatin-1920x1080.jpg) · [nucleosomes](fly-dna-nucleosomes-1920x1080.jpg) |
| 18 | **❓ Q-B1** "What characteristics describe a gene?" | [still](stop-q-B1-1920x1080.jpg) | [4K](stop-q-B1-3840x2160.jpg) |  |
| 19 | **✅ Q-B1**: D · All of these are correct | [still](stop-a-B1-1920x1080.jpg) | [4K](stop-a-B1-3840x2160.jpg) |  |
| 20 | **❓ Q-A3** "What is the sequence of the opposite DNA strand (5' to 3')?" | [still](stop-q-A3-1920x1080.jpg) | [4K](stop-q-A3-3840x2160.jpg) |  |
| 21 | **✅ Q-A3**: A · ATG TTT GGC TAA | [still](stop-a-A3-1920x1080.jpg) | [4K](stop-a-A3-3840x2160.jpg) |  |
| 22 | Base pairs | [still](stop-base-pairs-1920x1080.jpg) | [4K](stop-base-pairs-3840x2160.jpg) |  |
| 23 | **❓ Q-B2** "What are the factors binding to the start of the gene called?" | [still](stop-q-B2-1920x1080.jpg) | [4K](stop-q-B2-3840x2160.jpg) | [factors arrive](fly-q-B2-factors-arrive-1920x1080.jpg) |
| 24 | **✅ Q-B2**: C · Transcription factors | [still](stop-a-B2-1920x1080.jpg) | [4K](stop-a-B2-3840x2160.jpg) |  |
| 25 | Promoter and TATA box 🆕 | [still](stop-promoter-1920x1080.jpg) | [4K](stop-promoter-3840x2160.jpg) |  |
| 26 | Initiation 🆕 | [still](stop-initiation-1920x1080.jpg) | [4K](stop-initiation-3840x2160.jpg) | [recruit](fly-initiation-recruit-1920x1080.jpg) · [polymerase lands](fly-initiation-polymerase-lands-1920x1080.jpg) |
| 27 | **❓ Q-B3** "What is the molecule unzipping the DNA and copying one strand?" | [still](stop-q-B3-1920x1080.jpg) | [4K](stop-q-B3-3840x2160.jpg) |  |
| 28 | **✅ Q-B3**: D · RNA polymerase | [still](stop-a-B3-1920x1080.jpg) | [4K](stop-a-B3-3840x2160.jpg) |  |
| 29 | **❓ Q-B4** "What is RNA polymerase synthesizing?" | [still](stop-q-B4-1920x1080.jpg) | [4K](stop-q-B4-3840x2160.jpg) |  |
| 30 | **✅ Q-B4**: B · mRNA | [still](stop-a-B4-1920x1080.jpg) | [4K](stop-a-B4-3840x2160.jpg) |  |
| 31 | Elongation 🆕 | [still](stop-elongation-1920x1080.jpg) | [4K](stop-elongation-3840x2160.jpg) | [copying](fly-elongation-copying-1920x1080.jpg) |
| 32 | Transcription | [still](stop-transcription-1920x1080.jpg) | [4K](stop-transcription-3840x2160.jpg) |  |
| 33 | **❓ Q-B5** "mRNA is made by complementary base pairing. What is the mRNA sequence (5' to 3')?" | [still](stop-q-B5-1920x1080.jpg) | [4K](stop-q-B5-3840x2160.jpg) |  |
| 34 | **✅ Q-B5**: D · AUCGGU | [still](stop-a-B5-1920x1080.jpg) | [4K](stop-a-B5-3840x2160.jpg) |  |
| 35 | **❓ Q-B6** "Where does transcription take place in the cell?" | [still](stop-q-B6-1920x1080.jpg) | [4K](stop-q-B6-3840x2160.jpg) |  |
| 36 | **✅ Q-B6**: B · Nucleus | [still](stop-a-B6-1920x1080.jpg) | [4K](stop-a-B6-3840x2160.jpg) |  |
| 37 | **❓ Q-A4** "The mRNA message has just been copied. Has a protein been made yet?" | [still](stop-q-A4-1920x1080.jpg) | [4K](stop-q-A4-3840x2160.jpg) |  |
| 38 | **✅ Q-A4**: B · No — mRNA is only the message; nothing has been built yet | [still](stop-a-A4-1920x1080.jpg) | [4K](stop-a-A4-3840x2160.jpg) |  |
| 39 | Many polymerases at once 🆕 | [still](stop-many-polymerases-1920x1080.jpg) | [4K](stop-many-polymerases-3840x2160.jpg) | [trail](fly-many-polymerases-trail-1920x1080.jpg) |
| 40 | Termination 🆕 | [still](stop-termination-1920x1080.jpg) | [4K](stop-termination-3840x2160.jpg) | [let go](fly-termination-let-go-1920x1080.jpg) |
| 41 | DNA and RNA 🆕 | [still](stop-dna-vs-rna-1920x1080.jpg) | [4K](stop-dna-vs-rna-3840x2160.jpg) | [to rna](fly-dna-vs-rna-to-rna-1920x1080.jpg) |
| 42 | Deoxyribose and ribose 🆕 | [still](stop-sugars-1920x1080.jpg) | [4K](stop-sugars-3840x2160.jpg) |  |
| 43 | Three kinds of RNA 🆕 | [still](stop-rna-types-1920x1080.jpg) | [4K](stop-rna-types-3840x2160.jpg) |  |
| 44 | Pre-mRNA 🆕 | [still](stop-pre-mrna-1920x1080.jpg) | [4K](stop-pre-mrna-3840x2160.jpg) |  |
| 45 | 5′ cap and poly(A) tail 🆕 | [still](stop-cap-tail-1920x1080.jpg) | [4K](stop-cap-tail-3840x2160.jpg) | [cap](fly-cap-tail-cap-1920x1080.jpg) |
| 46 | Splicing 🆕 | [still](stop-splicing-1920x1080.jpg) | [4K](stop-splicing-3840x2160.jpg) | [loop out](fly-splicing-loop-out-1920x1080.jpg) · [join](fly-splicing-join-1920x1080.jpg) |
| 47 | Mature mRNA 🆕 | [still](stop-mature-mrna-1920x1080.jpg) | [4K](stop-mature-mrna-3840x2160.jpg) | [lariat leaves](fly-mature-mrna-lariat-leaves-1920x1080.jpg) |
| 48 | Alternative splicing 🆕 | [still](stop-alt-splicing-1920x1080.jpg) | [4K](stop-alt-splicing-3840x2160.jpg) |  |
| 49 | Prokaryotes do not process 🆕 | [still](stop-prokaryotes-1920x1080.jpg) | [4K](stop-prokaryotes-3840x2160.jpg) |  |
| 50 | mRNA leaves the nucleus | [still](stop-mrna-export-1920x1080.jpg) | [4K](stop-mrna-export-3840x2160.jpg) | [to pore](fly-mrna-export-to-pore-1920x1080.jpg) |
| 51 | Translation begins 🆕 | [still](stop-translation-start-1920x1080.jpg) | [4K](stop-translation-start-3840x2160.jpg) | [scanning](fly-translation-start-scanning-1920x1080.jpg) |
| 52 | Ribosome | [still](stop-ribosome-1920x1080.jpg) | [4K](stop-ribosome-3840x2160.jpg) | [assembly](fly-ribosome-assembly-1920x1080.jpg) |
| 53 | **❓ Q-A5** "What does this mRNA code for?" | [still](stop-q-A5-1920x1080.jpg) | [4K](stop-q-A5-3840x2160.jpg) |  |
| 54 | **✅ Q-A5**: A · Met – Phe – Gly – Stop | [still](stop-a-A5-1920x1080.jpg) | [4K](stop-a-A5-3840x2160.jpg) |  |
| 55 | P site and A site 🆕 | [still](stop-a-site-1920x1080.jpg) | [4K](stop-a-site-3840x2160.jpg) |  |
| 56 | Peptide bond 🆕 | [still](stop-peptide-bond-1920x1080.jpg) | [4K](stop-peptide-bond-3840x2160.jpg) |  |
| 57 | Elongation | [still](stop-translation-1920x1080.jpg) | [4K](stop-translation-3840x2160.jpg) | [elongation](fly-translation-elongation-1920x1080.jpg) |
| 58 | Stop codon 🆕 | [still](stop-stop-codon-1920x1080.jpg) | [4K](stop-stop-codon-3840x2160.jpg) |  |
| 59 | Release and recycling 🆕 | [still](stop-release-1920x1080.jpg) | [4K](stop-release-3840x2160.jpg) | [cut](fly-release-cut-1920x1080.jpg) · [split](fly-release-split-1920x1080.jpg) |
| 60 | Polysome 🆕 | [still](stop-polysome-1920x1080.jpg) | [4K](stop-polysome-3840x2160.jpg) |  |
| 61 | DNA → RNA → protein | [still](stop-folding-1920x1080.jpg) | [4K](stop-folding-3840x2160.jpg) | [fold](fly-folding-fold-1920x1080.jpg) · [assemble](fly-folding-assemble-1920x1080.jpg) |
| | **Part 2 · Practical rehearsal** | | | |
| 62 | The micropipette 🆕 | [still](stop-part-2-1920x1080.jpg) | [4K](stop-part-2-3840x2160.jpg) | [to bench](fly-part-2-to-bench-1920x1080.jpg) |
| 63 | Parts of a micropipette 🆕 | [still](stop-pipette-parts-1920x1080.jpg) | [4K](stop-pipette-parts-3840x2160.jpg) |  |
| 64 | Millilitres and microlitres 🆕 | [still](stop-units-1920x1080.jpg) | [4K](stop-units-3840x2160.jpg) |  |
| 65 | Setting the volume 🆕 | [still](stop-set-volume-1920x1080.jpg) | [4K](stop-set-volume-3840x2160.jpg) | [dial](fly-set-volume-dial-1920x1080.jpg) |
| 66 | Stay inside the range 🆕 | [still](stop-volume-range-1920x1080.jpg) | [4K](stop-volume-range-3840x2160.jpg) |  |
| 67 | Forward mode · aspirate 🆕 | [still](stop-forward-aspirate-1920x1080.jpg) | [4K](stop-forward-aspirate-3840x2160.jpg) | [draw](fly-forward-aspirate-draw-1920x1080.jpg) |
| 68 | Forward mode · dispense 🆕 | [still](stop-forward-dispense-1920x1080.jpg) | [4K](stop-forward-dispense-3840x2160.jpg) | [dispense](fly-forward-dispense-dispense-1920x1080.jpg) |
| 69 | Reverse mode · aspirate 🆕 | [still](stop-reverse-aspirate-1920x1080.jpg) | [4K](stop-reverse-aspirate-3840x2160.jpg) | [draw](fly-reverse-aspirate-draw-1920x1080.jpg) |
| 70 | Reverse mode · dispense 🆕 | [still](stop-reverse-dispense-1920x1080.jpg) | [4K](stop-reverse-dispense-3840x2160.jpg) | [dispense](fly-reverse-dispense-dispense-1920x1080.jpg) |
| 71 | Repeat mode · aspirate once 🆕 | [still](stop-repeat-aspirate-1920x1080.jpg) | [4K](stop-repeat-aspirate-3840x2160.jpg) |  |
| 72 | Repeat mode · dispense aliquots 🆕 | [still](stop-repeat-dispense-1920x1080.jpg) | [4K](stop-repeat-dispense-3840x2160.jpg) | [aliquot 1](fly-repeat-dispense-aliquot-1-1920x1080.jpg) · [aliquot 3](fly-repeat-dispense-aliquot-3-1920x1080.jpg) |

The 4K stills are native 4K renders. On the M4 Air, a 4K screen gets an upscaled render of about 1080p class; see Performance below.

## Questions (approved set, for retest)

Thomas approved the full set of 11 questions. **One shared file is the single source of truth:** [visual/content/questions.json](../../visual/content/questions.json). The stage draws its cards from it, and Codex's phone polling reads the same records. The file is Thomas's, unchanged except for a screen-only `figure` added to Q-A3, Q-B5 and Q-A5 (the data the strand and codon-chart drawings need).

At every question:

1. The picture freezes and dims. A card shows "Question n of 11", the question, options A–D and any figure.
2. Students answer on their phones. Phones only ever get `studentView`: id, code, stem, context and options.
3. **next** reveals: the correct option lights green with a tick, the others dim, the reveal line opens beneath, and any figure fills in its answer. The key (`revealView`) leaves the scene only on arrival at the reveal stop.
4. The following **next** continues the journey.

| Code | Where in the journey | Answer | On screen |
|---|---|---|---|
| Q-A1 | Red blood cell | C · A protein | |
| Q-A2 | Amino-acid sequence, before the sickle stop | C · shape and function can change | The reveal sets up the sickle stop that follows. |
| Q-B1 | DNA (β-globin gene) | D · All of these are correct | |
| Q-A3 | DNA, before base pairs | A · ATG TTT GGC TAA | Strands figure: template 3′ TAC AAA CCG ATT 5′ over the opposite strand as ? cells, filled on reveal. |
| Q-B2 | New scene: transcription factors bind the promoter | C · Transcription factors | The reveal labels them in the scene. |
| Q-B3 | RNA polymerase lands; frozen mid-copy | D · RNA polymerase | Labelled at the reveal. |
| Q-B4 | Same moment | B · mRNA | The growing mRNA is labelled at the reveal. |
| Q-B5 | Transcription | D · AUCGGU | Strands figure: template 3′ TAGCCA 5′ over mRNA ? cells; the 3D template strand is labelled "Template strand". The callback to Q-A3's option B. |
| Q-B6 | Transcription | B · Nucleus | |
| Q-A4 | Transcription, before the mRNA leaves | B · No, mRNA is only the message | |
| Q-A5 | Ribosome, before translation | A · Met – Phe – Gly – Stop | Wide card: mRNA 5′ AUG UUU GGC UAA 3′ beside a full standard codon chart. The reveal highlights the four codons in the chart and writes Met, Phe, Gly, Stop under them. |

**The scene for Q-B2.** Three stylised transcription factors (green) fly in and bind the HBB promoter at its **real** sequence boxes, positions relative to the transcription start:

- the CACCC box (−90 to −86);
- the CCAAT box (−76 to −72);
- the TATA box (CATAAAA, −32 to −26).

The positions come from our NG_059281.1 sequence. RNA polymerase then lands beside them at the transcription start, and the factors stay bound while it copies. Like the polymerase, the factor shapes are stylised, not atomic structures ([visual/assets/machines/CREDITS.md](../../visual/assets/machines/CREDITS.md)).

**Checks on this branch:**

- **Shared file.** `npm run test:questions`: 9 of 9 passed. All 11 approved keys; student views carry no `correct_index`, `reveal_en` or `figure`; public stop data has no key until its reveal stop; both pairing answers and the codon translation are checked against base-pairing rules and the standard genetic code.
- **Advance test.** `npm run test:advance` across all 38 stops: **all passed**. One press of next per stop (1 → 38), then previous all the way back: 74 of 74 landed on the adjacent stop and stayed still for 10 s. Also a held key, three quick presses, a mid-flight reversal, 74 single `applyState` stage changes (each held 10 s) and one `applyState` jump.
- **Secrecy in the browser** (new section 7 of the advance test): passed. `window.presentation.stops` holds student views only; at each of the 11 questions the card in the page has no marked option and no reveal line; on arrival at each reveal stop the event carries the key and the correct option lights.
- **Fixes after the first review (Thomas, 17 December).** Q-B5's `context_en` now reads only "Template DNA strand (3' to 5'): TAGCCA"; the stage direction is gone, and the file check now refuses presenter notes in any text a phone shows. At the DNA stop, the pink octamer is labelled **Histone proteins** and **DNA wrapped around** points at the DNA wound round it (before, "Wrapped around histones" pointed at the pink core).
- **Stills reviewed** at 720p and 1080p: every question and reveal card, the strands figures (Q-A3, Q-B5), the codon chart (Q-A5) and a mid-reveal frame.
- **Performance (re-run on mains power, 17 December, `npm run capture:perf` at 4K adaptive, all 38 stops and 37 transitions of PR #8):** 58.9–60.2 fps average on every stop and transition; worst p95 frame 18.1 ms. Internal resolution started at scale 0.88 and stepped to 0.77 on the way into the Q-A1 reveal and to 0.70 (the floor, 1791×1007) on the way out of it; the longest single frames were 66.0 ms and 113.5 ms on those two steps, otherwise at most 50.5 ms. (The earlier run on battery at 6 % read a flat 30 fps and is replaced.)

**Needs your judgement (questions):**

1. **Screen typography.** The file's plain `'` and `"` are shown on screen as primes (3′, 5′), apostrophes (’) and curly quotes. The file itself is unchanged.
2. **"Question n of 11"** is numbered in journey order (Q-B1 is question 3). Keep the counter, or show the codes?
3. **"Over 3 billion base pairs … in one cell"** (Q-B2). About 3.1 billion is one copy of the genome. A body cell carries two copies, about 6.2 billion, so the sentence is true but understated.
4. **Density.** From the DNA stop to the mRNA leaving the nucleus, 16 of the 20 stops are question or reveal stops. Is that the right pace for the lesson?
5. **Licence condition** (see CREDITS): Q-B1 to Q-B6 are adapted from HHMI BioInteractive under CC BY-NC-SA 4.0: non-commercial use, credit to HHMI BioInteractive, and the same licence if the questions are shared on. Q-A1 to Q-A5 are recorded as yours.

## Proven on screen

These were rendered and checked on this Mac (MacBook Air M4, Chrome, Metal GPU).

### Anatomy: BodyParts3D 4.0, CC BY 4.0

- **The licence was verified on the source page itself.** The README's licence section was last updated 2025-02-25. It names Creative Commons Attribution 4.0 International.
- **Required attribution**, to put on the credits slide unchanged: *"BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International"*.
- **One stale link.** The OBJ headers still point to a licence page that now returns 404. Earlier releases were CC BY-SA 2.1 JP. The current licence is followed.
- **Recorded in the repo.** Zip checksum, the FMA concepts used, the decimation method, and checksums of the derived files: [visual/assets/body/CREDITS.md](../../visual/assets/body/CREDITS.md).
- **What is shown.** Skin as a glass silhouette, the systemic arterial tree, the venous system, the heart and the skeleton: 447 k triangles, 8.3 MB.
- **On screen.** A pulse wave runs out from the heart, and the heart beats.
- **Real path.** The fly-in enters the left radial artery (the wrist pulse) at its real position.

### DNA: procedural B-DNA, validated against PDB 1BNA (CC0)

- **The template is measured, not drawn.**
  - Rise 3.335 Å, twist 35.2°, 10.2 bp per turn, right-handed, phosphate radius 9.0 Å.
  - Rebuilt on 1BNA's own axis, it matches the crystal at **1.27 Å RMSD** (40 backbone atoms).
  - The minor groove is narrow at the AATT centre (3.1 Å minimum), as published.
- **The DNA on screen is real HBB sequence.** It is a 680 bp window from NCBI RefSeqGene **NG_059281.1**: promoter → transcription start → exon 1, with the β-globin gene highlighted from the transcription start.
- **The mRNA is NM_000518.5.**
- **Checks.** The build stops unless all three pass:
  - the CDS translates to Met + the 2DN1 β chain + stop;
  - this translation equals RefSeq's own;
  - the genomic exons, spliced together, equal the mRNA.
- **Base pairing.** It is shown with fixed colours: A green, T red, G amber, C blue, U pink. The base-pairs stop shows ATGGTG pairing with TACCAC, which is the real coding strand at the start codon.
- **Transcription.**
  - RNA polymerase lands at the transcription start and opens a bubble.
  - It copies along the template, and the mRNA grows from it with **U in place of T**: the mRNA letters are the real NM_000518 sequence.
- **Translation.**
  - The mRNA exits through a nuclear pore.
  - The ribosome assembles on it with **AUG in the P site**.
  - tRNAs bring amino acids codon by codon: Met, Val, His, Leu, Thr, Pro, Glu.
  - The chain grows out of the exit tunnel, folds into the β chain, and assembles into the 2DN1 tetramer.
- **Naming.** "DNA → RNA → protein" appears **only on the last stop**.
- **Recorded in the repo:** [visual/assets/dna/CREDITS.md](../../visual/assets/dna/CREDITS.md).

### Science guardrail: no nucleus in a mature red cell

- Transcription happens **only** inside an erythroblast in bone marrow. The journey "rewinds" there with the subtitle *"Rewind to bone marrow: a young red cell still has its nucleus"*.
- The same frame shows a mature red cell labelled *"Mature red cell: no nucleus"*.
- No DNA or RNA is ever drawn inside a circulating red cell.

### Interactive questions

- **11 multiple-choice questions** (❓ → ✅), each two stops: the question, then the reveal. Each question freezes ambient motion, dims the picture by 55 % and shows its card.
- **←** always returns one stop. Stepping back from a reveal to its question hides the answer again.
- To Phase 1 these are ordinary stages: `applyState({stage})` covers stages 1–38.

### Unchanged contract

`window.presentation.applyState({stage, yaw, pitch, scale, x, y, frozen})` is unchanged. Phase 1 gestures can drive every stop.

`state()` also returns `id`, `question` (true at a question stop), `reveal` (true at its reveal stop) and `qid` (the question's code).

### Performance and robustness

| Screen | Internal render | Result across all 21 stops and 20 transitions |
|---|---|---|
| 1080p | 1920×1080; steps once to 1689×950 | 60 fps average everywhere. The transition with the step averaged 58.3; p95 frame ≤ 18.0 ms. |
| 4K, adaptive | 1982×1115, chosen at load | 59.7–60.2 fps; p95 frame ≤ 18.0 ms |

- There are a few single-frame outliers, each once per run:
  - 123 ms at 1080p, the one resolution step;
  - 34–45 ms entering transcription or the final fold.
- **Offline and soak:** 0 external requests, 0 errors, flat memory. See the [results below](#offline-and-soak-results).
- **Phase 1 untouched.** Nothing under `web/` or in the Phase 1 root files was changed.

### Offline and soak results

Checked in headless Chrome with the Metal GPU, with every non-local request blocked.

- **Offline.** The page made 36 local requests and **0 external** requests, with **0** console or page errors.
- **Phase 1 hand-off (`applyState`).** All 21 stages were driven forward with yaw, pitch, scale and pan changes, with `frozen` toggled on every third stage, and then driven back. Every stage landed on the right stop.
- **Soak.** 8 minutes: the `applyState` pass above, then three full journeys with rotate, zoom, pan and reset at every stop. JS heap stayed flat at 49–52 MB, with 0 errors.

## Needs your judgement

1. **Glass human.** The body is a translucent glass silhouette with glowing vessels, not an opaque anatomical figure. Is that the look you want on the opening stop?
2. **"About 5 litres of blood, pumped by the heart."** The typical adult range is 4.5–5.5 L. Keep, or say "4–6 litres"?
3. **Few limb veins.** BodyParts3D's venous tree is sparse in the arms and legs, so veins read mainly in the trunk. Acceptable, or should arteries only be shown?
4. **Stylised molecular machines.** RNA polymerase, the ribosome, tRNA, the nuclear pore and histones are protein-like shapes at the right size, **not atomic structures**. Only haemoglobin and the DNA geometry are real data. Is this level fine, or do you want deposited structures for any of them?
5. **Compressed space and time.**
   - Distances are shortened. The pore is closer to the gene than in a real nucleus, and the ribosome waits just outside the pore.
   - Transcription is shown as the polymerase moving along DNA that stays still.
   - Only 7 codons are translated before the chain folds.
6. ~~**Splicing is not shown.**~~ Now shown in the two-part lesson (stops 44–48).
7. **Met is trimmed without a label.** During folding, the initiator Met is removed, because the mature β chain starts at Val. Add a small caption, or leave it unsaid?
8. **The sickle stop** names sickle-cell haemoglobin and GAG → GTG. This may overlap with Part 2. Keep, soften to "one change", or drop the disease name?
9. **The "rewind" device.** Going from a circulating red cell back in time to a developing cell in bone marrow is a narrative jump. Is the subtitle clear enough for your class?
10. **Question positions.** The wording is approved and lives in [visual/content/questions.json](../../visual/content/questions.json). The positions are in [visual/src/story.js](../../visual/src/story.js) and listed above. Are these the right moments?
11. **Base-pair colours** (A green, T red, G amber, C blue, U pink). Do they match any colour code your students already know?
12. **Pace.** The new fly-ins take 3.4–8 s. Each question card takes 1.1 s to appear. Without talking, the full forward run is about 89 s of motion. Change any fly-in that feels too slow or too fast for your talking pace.

## For Codex (integration)

Full notes are in [visual/README.md](../../visual/README.md#for-codex-shared-questions). In short:

- Read questions from `visual/content/questions.json` through `visual/content/questions.mjs` (`studentView` for phones, `revealView` at the reveal). Retire the copies in `web/journey.js` (`options`) and `room/lesson.js` (`keys`).
- Raise `web/controls.js` `last = 21` to **72** (38 on PR #8 alone).
- Question stops are `q-A1` … ; their reveal stops are `a-A1` … . Open the poll at a question stop; release the key at its reveal stop (`presentation:stop` carries it there).
- The stage now draws the options itself; drop the duplicate `#choices` overlay in `web/stage.js` (keep the QR invite).
- Update `tests/journey*.js` (72 stops, 11 questions, 4 options each; the new stop ids).
- **New with the two-part lesson:** every public stop carries `part` (1 theory, 2 practical rehearsal); Part 2 starts at stage 62 (`part-2`). The question and reveal ids are unchanged; no question is asked in Part 2. Nothing in `web/`, `room/` or `server.js` was touched.
