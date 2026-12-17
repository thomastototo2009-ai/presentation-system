# Phase 2 full journey: human body → haemoglobin → DNA → RNA → protein

**Approved by Thomas on 16 December 2026 and merged into `main` through PR #6.** It was built on branch `phase2/full-journey`.

**New, for Thomas to retest: the approved question set** (branch `phase2/transcription-checkpoints`, PR #8, not merged). All 11 questions are multiple choice (A–D) and are read from one shared file, `visual/content/questions.json`. See [Questions](#questions-approved-set-for-retest) below. With them, the journey has **38 stops**.

It extends the approved red blood cell → haemoglobin direction in both directions:

- **Front:** a whole 3D human, then the blood vessels, then blood flow, joining the existing red blood cell stop.
- **Back:** from the β-chain sequence to where the instructions live, then DNA, transcription and translation, closing the loop back to haemoglobin.

```
cd visual && npm run serve      # then open http://127.0.0.1:8080/ on the big screen
```

**F** fullscreen · **→** next (also reveals a question's answer) · **←** back · **Home/End** first/last stop. More detail is in [visual/README.md](../../visual/README.md).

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

[journey-1920x1080.mp4](journey-1920x1080.mp4) plays all 38 stops forward in 3 min 28 s, including all 11 questions and their reveals. It is 1080p, 30 fps, deterministic frames, with a 2.5 s hold at each stop and 4 s at the end. It is compressed to 24 MB for the repo; a higher-quality (CRF 18, about 210 MB) render can be regenerated with `npm run capture:video`.

## Stops

Markers:

- ❓ a question: the picture freezes and dims; the card shows the question, options A–D and, for Q-A3, Q-B5 and Q-A5, a figure. Students answer on their phones.
- ✅ its reveal: **next** lights the correct option and opens the reveal line beneath; the following **next** continues the journey.

Stills are named by stop id (`stop-<id>`, `fly-<stop>-<moment>`), so inserting stops does not rename them.

| # | Stop | 1080p | 4K | In-between frames |
|---|---|---|---|---|
| 1 | The human body | [still](stop-human-1920x1080.jpg) | [4K](stop-human-3840x2160.jpg) |  |
| 2 | Blood vessels | [still](stop-vessels-1920x1080.jpg) | [4K](stop-vessels-3840x2160.jpg) | [to the arm](fly-vessels-to-arm-1920x1080.jpg) |
| 3 | Blood flow | [still](stop-blood-flow-1920x1080.jpg) | [4K](stop-blood-flow-3840x2160.jpg) | [dive](fly-blood-flow-dive-1920x1080.jpg) · [lumen](fly-blood-flow-lumen-1920x1080.jpg) |
| 4 | Red blood cell | [still](stop-red-blood-cell-1920x1080.jpg) | [4K](stop-red-blood-cell-3840x2160.jpg) | [to the cell](fly-red-blood-cell-to-cell-1920x1080.jpg) |
| 5 | **❓ Q-A1** "What inside a red blood cell grabs hold of oxygen?" | [still](stop-q-A1-1920x1080.jpg) | [4K](stop-q-A1-3840x2160.jpg) |  |
| 6 | **✅ Q-A1**: C · A protein | [still](stop-a-A1-1920x1080.jpg) | [4K](stop-a-A1-3840x2160.jpg) |  |
| 7 | Haemoglobin | [still](stop-haemoglobin-1920x1080.jpg) | [4K](stop-haemoglobin-3840x2160.jpg) | [dive](fly-haemoglobin-dive-1920x1080.jpg) · [membrane](fly-haemoglobin-membrane-1920x1080.jpg) · [crowd](fly-haemoglobin-crowd-1920x1080.jpg) · [arrive](fly-haemoglobin-arrive-1920x1080.jpg) |
| 8 | Oxygen binding | [still](stop-haem-o2-1920x1080.jpg) | [4K](stop-haem-o2-3840x2160.jpg) | [glass](fly-haem-o2-reveal-1920x1080.jpg) |
| 9 | Amino-acid sequence | [still](stop-sequence-1920x1080.jpg) | [4K](stop-sequence-3840x2160.jpg) | [unspool](fly-sequence-unspool-1920x1080.jpg) |
| 10 | **❓ Q-A2** "Haemoglobin's beta chain has 146 amino acids. If just one is wrong, what can happen?" | [still](stop-q-A2-1920x1080.jpg) | [4K](stop-q-A2-3840x2160.jpg) |  |
| 11 | **✅ Q-A2**: C · The protein's shape and function can change, sometimes seriously | [still](stop-a-A2-1920x1080.jpg) | [4K](stop-a-A2-3840x2160.jpg) |  |
| 12 | One wrong amino acid | [still](stop-sickle-1920x1080.jpg) | [4K](stop-sickle-3840x2160.jpg) |  |
| 13 | Where the instructions live | [still](stop-erythroblast-1920x1080.jpg) | [4K](stop-erythroblast-3840x2160.jpg) | [rewind](fly-erythroblast-rewind-1920x1080.jpg) · [rewind 2](fly-erythroblast-rewind2-1920x1080.jpg) · [marrow](fly-erythroblast-marrow-1920x1080.jpg) |
| 14 | DNA | [still](stop-dna-1920x1080.jpg) | [4K](stop-dna-3840x2160.jpg) | [into the nucleus](fly-dna-into-nucleus-1920x1080.jpg) · [chromatin](fly-dna-chromatin-1920x1080.jpg) · [nucleosomes](fly-dna-nucleosomes-1920x1080.jpg) |
| 15 | **❓ Q-B1** "What characteristics describe a gene?" | [still](stop-q-B1-1920x1080.jpg) | [4K](stop-q-B1-3840x2160.jpg) |  |
| 16 | **✅ Q-B1**: D · All of these are correct | [still](stop-a-B1-1920x1080.jpg) | [4K](stop-a-B1-3840x2160.jpg) |  |
| 17 | **❓ Q-A3** "What is the sequence of the opposite DNA strand (5' to 3')?" | [still](stop-q-A3-1920x1080.jpg) | [4K](stop-q-A3-3840x2160.jpg) |  |
| 18 | **✅ Q-A3**: A · ATG TTT GGC TAA | [still](stop-a-A3-1920x1080.jpg) | [4K](stop-a-A3-3840x2160.jpg) |  |
| 19 | Base pairs | [still](stop-base-pairs-1920x1080.jpg) | [4K](stop-base-pairs-3840x2160.jpg) |  |
| 20 | **❓ Q-B2** "What are the factors binding to the start of the gene called?" | [still](stop-q-B2-1920x1080.jpg) | [4K](stop-q-B2-3840x2160.jpg) | [factors arrive](fly-q-B2-factors-arrive-1920x1080.jpg) |
| 21 | **✅ Q-B2**: C · Transcription factors | [still](stop-a-B2-1920x1080.jpg) | [4K](stop-a-B2-3840x2160.jpg) |  |
| 22 | **❓ Q-B3** "What is the molecule unzipping the DNA and copying one strand?" | [still](stop-q-B3-1920x1080.jpg) | [4K](stop-q-B3-3840x2160.jpg) | [polymerase lands](fly-q-B3-polymerase-lands-1920x1080.jpg) · [copying](fly-q-B3-copying-1920x1080.jpg) |
| 23 | **✅ Q-B3**: D · RNA polymerase | [still](stop-a-B3-1920x1080.jpg) | [4K](stop-a-B3-3840x2160.jpg) |  |
| 24 | **❓ Q-B4** "What is RNA polymerase synthesizing?" | [still](stop-q-B4-1920x1080.jpg) | [4K](stop-q-B4-3840x2160.jpg) |  |
| 25 | **✅ Q-B4**: B · mRNA | [still](stop-a-B4-1920x1080.jpg) | [4K](stop-a-B4-3840x2160.jpg) |  |
| 26 | Transcription | [still](stop-transcription-1920x1080.jpg) | [4K](stop-transcription-3840x2160.jpg) |  |
| 27 | **❓ Q-B5** "mRNA is made by complementary base pairing. What is the mRNA sequence (5' to 3')?" | [still](stop-q-B5-1920x1080.jpg) | [4K](stop-q-B5-3840x2160.jpg) |  |
| 28 | **✅ Q-B5**: D · AUCGGU | [still](stop-a-B5-1920x1080.jpg) | [4K](stop-a-B5-3840x2160.jpg) |  |
| 29 | **❓ Q-B6** "Where does transcription take place in the cell?" | [still](stop-q-B6-1920x1080.jpg) | [4K](stop-q-B6-3840x2160.jpg) |  |
| 30 | **✅ Q-B6**: B · Nucleus | [still](stop-a-B6-1920x1080.jpg) | [4K](stop-a-B6-3840x2160.jpg) |  |
| 31 | **❓ Q-A4** "The mRNA message has just been copied. Has a protein been made yet?" | [still](stop-q-A4-1920x1080.jpg) | [4K](stop-q-A4-3840x2160.jpg) |  |
| 32 | **✅ Q-A4**: B · No — mRNA is only the message; nothing has been built yet | [still](stop-a-A4-1920x1080.jpg) | [4K](stop-a-A4-3840x2160.jpg) |  |
| 33 | mRNA leaves the nucleus | [still](stop-mrna-export-1920x1080.jpg) | [4K](stop-mrna-export-3840x2160.jpg) | [release](fly-mrna-export-release-1920x1080.jpg) · [to the pore](fly-mrna-export-to-pore-1920x1080.jpg) |
| 34 | Ribosome | [still](stop-ribosome-1920x1080.jpg) | [4K](stop-ribosome-3840x2160.jpg) | [ribosome assembles](fly-ribosome-assembly-1920x1080.jpg) |
| 35 | **❓ Q-A5** "What does this mRNA code for?" | [still](stop-q-A5-1920x1080.jpg) | [4K](stop-q-A5-3840x2160.jpg) |  |
| 36 | **✅ Q-A5**: A · Met – Phe – Gly – Stop | [still](stop-a-A5-1920x1080.jpg) | [4K](stop-a-A5-3840x2160.jpg) |  |
| 37 | Translation | [still](stop-translation-1920x1080.jpg) | [4K](stop-translation-3840x2160.jpg) | [elongation](fly-translation-elongation-1920x1080.jpg) |
| 38 | DNA → RNA → protein | [still](stop-folding-1920x1080.jpg) | [4K](stop-folding-3840x2160.jpg) | [fold](fly-folding-fold-1920x1080.jpg) · [fold 2](fly-folding-fold2-1920x1080.jpg) · [assemble](fly-folding-assemble-1920x1080.jpg) |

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
- **Performance: not measured on this version.** The perf run happened with the Mac on battery at 6 %, where Chrome caps at 30 fps (every stop read exactly 30.0, including the simplest), so it says nothing about the GPU. The scenes are unchanged from the 33-stop version, which held 60 fps at 4K adaptive on every new stop. The cards are HTML; the codon chart adds about 130 small text elements, shown only at Q-A5. **Re-run `npm run capture:perf` on mains power with other apps closed before the lesson.**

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
6. **Splicing is not shown.** Exon 1 is copied, and the mRNA that leaves the nucleus is the mature spliced mRNA. Introns and splicing are left out to keep the story to four ideas. Mention it verbally?
7. **Met is trimmed without a label.** During folding, the initiator Met is removed, because the mature β chain starts at Val. Add a small caption, or leave it unsaid?
8. **The sickle stop** names sickle-cell haemoglobin and GAG → GTG. This may overlap with Part 2. Keep, soften to "one change", or drop the disease name?
9. **The "rewind" device.** Going from a circulating red cell back in time to a developing cell in bone marrow is a narrative jump. Is the subtitle clear enough for your class?
10. **Question positions.** The wording is approved and lives in [visual/content/questions.json](../../visual/content/questions.json). The positions are in [visual/src/story.js](../../visual/src/story.js) and listed above. Are these the right moments?
11. **Base-pair colours** (A green, T red, G amber, C blue, U pink). Do they match any colour code your students already know?
12. **Pace.** The new fly-ins take 3.4–8 s. Each question card takes 1.1 s to appear. Without talking, the full forward run is about 89 s of motion. Change any fly-in that feels too slow or too fast for your talking pace.

## For Codex (integration)

Full notes are in [visual/README.md](../../visual/README.md#for-codex-shared-questions). In short:

- Read questions from `visual/content/questions.json` through `visual/content/questions.mjs` (`studentView` for phones, `revealView` at the reveal). Retire the copies in `web/journey.js` (`options`) and `room/lesson.js` (`keys`).
- Raise `web/controls.js` `last = 21` to 38.
- Question stops are `q-A1` … ; their reveal stops are `a-A1` … . Open the poll at a question stop; release the key at its reveal stop (`presentation:stop` carries it there).
- The stage now draws the options itself; drop the duplicate `#choices` overlay in `web/stage.js` (keep the QR invite).
- Update `tests/journey*.js` (38 stops, 11 questions, 4 options each).
