# Phase 2 full journey: human body → haemoglobin → DNA → RNA → protein

**Approved by Thomas on 16 December 2026 and merged into `main` through PR #6.** It was built on branch `phase2/full-journey`.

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

[journey-1920x1080.mp4](journey-1920x1080.mp4) plays all 21 stops forward in 2 min 24 s: 1080p, 30 fps, deterministic frames, with a 2.5 s hold at each stop and 4 s at the end. It is compressed to 21 MB for the repo; a higher-quality (CRF 18, about 200 MB) render can be regenerated with `npm run capture:video`.

## Stops

Bold rows are new on this branch. ❓ marks an interactive question stop: the picture freezes and dims, an English question card appears, and **next** reveals the answer.

| # | Stop | 1080p | 4K | In-between frames |
|---|---|---|---|---|
| **1** | **The human body** | [still](s00-human-1920x1080.jpg) | [4K](s00-human-3840x2160.jpg) | [to the arm](f00-to-arm-1920x1080.jpg) |
| **2** | **Blood vessels** | [still](s01-vessels-1920x1080.jpg) | [4K](s01-vessels-3840x2160.jpg) | [dive](f01-dive-1920x1080.jpg) · [lumen](f01-lumen-1920x1080.jpg) |
| 3 | Blood flow | [still](s02-blood-flow-1920x1080.jpg) | [4K](s02-blood-flow-3840x2160.jpg) | [to the cell](f02-to-cell-1920x1080.jpg) |
| 4 | Red blood cell | [still](s03-red-blood-cell-1920x1080.jpg) | [4K](s03-red-blood-cell-3840x2160.jpg) | |
| **5** | ❓ **"What inside a red blood cell carries the oxygen?"** | [still](s04-question-carrier-1920x1080.jpg) | [4K](s04-question-carrier-3840x2160.jpg) | [dive](f04-dive-1920x1080.jpg) · [membrane](f04-membrane-1920x1080.jpg) · [crowd](f04-crowd-1920x1080.jpg) · [arrive](f04-arrive-1920x1080.jpg) |
| 6 | Haemoglobin (the answer) | [still](s05-haemoglobin-1920x1080.jpg) | [4K](s05-haemoglobin-3840x2160.jpg) | [glass](f05-reveal-1920x1080.jpg) |
| 7 | Oxygen binding | [still](s06-oxygen-binding-1920x1080.jpg) | [4K](s06-oxygen-binding-3840x2160.jpg) | [unspool](f06-unspool-1920x1080.jpg) |
| 8 | Amino-acid sequence | [still](s07-sequence-1920x1080.jpg) | [4K](s07-sequence-3840x2160.jpg) | |
| **9** | ❓ **"What if one amino acid in this chain were wrong?"** | [still](s08-question-one-change-1920x1080.jpg) | [4K](s08-question-one-change-3840x2160.jpg) | |
| **10** | **One wrong amino acid** (Glu → Val, sickle cell) | [still](s09-sickle-1920x1080.jpg) | [4K](s09-sickle-3840x2160.jpg) | [rewind](f09-rewind-1920x1080.jpg) · [rewind 2](f09-rewind2-1920x1080.jpg) · [marrow](f09-marrow-1920x1080.jpg) |
| **11** | **Where the instructions live** (erythroblast in bone marrow) | [still](s10-erythroblast-1920x1080.jpg) | [4K](s10-erythroblast-3840x2160.jpg) | [into the nucleus](f10-into-nucleus-1920x1080.jpg) · [chromatin](f10-chromatin-1920x1080.jpg) · [nucleosomes](f10-nucleosomes-1920x1080.jpg) |
| **12** | **DNA** (the β-globin gene) | [still](s11-dna-1920x1080.jpg) | [4K](s11-dna-3840x2160.jpg) | |
| **13** | ❓ **"One strand reads A T G G T G. What does the other strand read?"** | [still](s12-question-pairing-1920x1080.jpg) | [4K](s12-question-pairing-3840x2160.jpg) | |
| **14** | **Base pairs** (answer: TACCAC) | [still](s13-base-pairs-1920x1080.jpg) | [4K](s13-base-pairs-3840x2160.jpg) | [polymerase lands](f13-polymerase-1920x1080.jpg) · [copying](f13-copying-1920x1080.jpg) |
| **15** | **Transcription** | [still](s14-transcription-1920x1080.jpg) | [4K](s14-transcription-3840x2160.jpg) | |
| **16** | ❓ **"Has a protein been made yet?"** | [still](s15-question-protein-1920x1080.jpg) | [4K](s15-question-protein-3840x2160.jpg) | [release](f15-release-1920x1080.jpg) · [to the pore](f15-to-pore-1920x1080.jpg) |
| **17** | **mRNA leaves the nucleus** (answer: not yet) | [still](s16-mrna-export-1920x1080.jpg) | [4K](s16-mrna-export-3840x2160.jpg) | [ribosome assembles](f16-assembly-1920x1080.jpg) |
| **18** | **Ribosome** | [still](s17-ribosome-1920x1080.jpg) | [4K](s17-ribosome-3840x2160.jpg) | |
| **19** | ❓ **"The first codon is AUG. Which amino acid does it bring?"** | [still](s18-question-codon-1920x1080.jpg) | [4K](s18-question-codon-3840x2160.jpg) | [elongation](f18-elongation-1920x1080.jpg) |
| **20** | **Translation** (answer: AUG = Met) | [still](s19-translation-1920x1080.jpg) | [4K](s19-translation-3840x2160.jpg) | [fold](f19-fold-1920x1080.jpg) · [fold 2](f19-fold2-1920x1080.jpg) · [assemble](f19-assemble-1920x1080.jpg) |
| **21** | **DNA → RNA → protein** | [still](s20-dna-rna-protein-1920x1080.jpg) | [4K](s20-dna-rna-protein-3840x2160.jpg) | |

The 4K stills are native 4K renders. On the M4 Air, a 4K screen gets an upscaled render of about 1080p class; see Performance below.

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

### Interactive checkpoints

- There are five question stops, all in English. Each one:
  - freezes ambient motion;
  - dims the picture by 55 %;
  - shows a large question card.
- **next** reveals the answer by flying to the following stop. **←** returns to the question.
- They are ordinary stops to Phase 1, because `applyState({stage})` covers stages 1–21.

### Unchanged contract

`window.presentation.applyState({stage, yaw, pitch, scale, x, y, frozen})` is unchanged. Phase 1 gestures can drive every stop.

`state()` now also returns `id` and `question`.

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
10. **Question wording and positions.** The five questions are listed in the table above. The wording is in [visual/src/story.js](../../visual/src/story.js). Are these the right moments and phrasing?
11. **Base-pair colours** (A green, T red, G amber, C blue, U pink). Do they match any colour code your students already know?
12. **Pace.** The new fly-ins take 3.4–8 s. Each question card takes 1.1 s to appear. Without talking, the full forward run is about 89 s of motion. Change any fly-in that feels too slow or too fast for your talking pace.

## For Codex (integration)

- **The Phase 1 stage cap must be raised.**
  - `web/controls.js` has `last = 11`. The journey now has **21** stops.
  - This branch does not touch Phase 1, so the cap still needs to change to 21 there.
  - Until it does, gestures cannot advance beyond stop 11 (the erythroblast).
- **Question-stop freeze is separate from `frozen`.**
  - The question-stop freeze is built into the scene and lifts when the stage advances.
  - Phase 1's `frozen` still means "pause ambient motion, block actions except resume".
