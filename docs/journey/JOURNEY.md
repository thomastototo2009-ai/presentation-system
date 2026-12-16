# Phase 2 full journey: human body → haemoglobin → DNA → RNA → protein

**Approved by Thomas on 16 December 2026 and merged into `main` through PR #6.** It was built on branch `phase2/full-journey`.

**New, for Thomas to approve: six transcription checkpoints** (branch `phase2/transcription-checkpoints`, not merged). See [Transcription checkpoints](#transcription-checkpoints-new-for-approval) below. With them, the journey has **33 stops**.

It extends the approved red blood cell → haemoglobin direction in both directions:

- **Front:** a whole 3D human, then the blood vessels, then blood flow, joining the existing red blood cell stop.
- **Back:** from the β-chain sequence to where the instructions live, then DNA, transcription and translation, closing the loop back to haemoglobin.

```
cd visual && npm run serve      # then open http://127.0.0.1:8080/ on the big screen
```

**F** fullscreen · **→** next (also reveals a question's or checkpoint's answer) · **←** back · **Home/End** first/last stop. More detail is in [visual/README.md](../../visual/README.md).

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

[journey-1920x1080.mp4](journey-1920x1080.mp4) plays all 33 stops forward in 3 min 11 s, including the six checkpoints and their reveals. It is 1080p, 30 fps, deterministic frames, with a 2.5 s hold at each stop and 4 s at the end. It is compressed to 23 MB for the repo; a higher-quality (CRF 18, about 210 MB) render can be regenerated with `npm run capture:video`.

## Stops

Bold rows are the new transcription checkpoints. Markers:

- ❓ an open question: the picture freezes and dims, a question card appears, and **next** flies on to the answer;
- ☑️ a checkpoint: question plus lettered options for students to answer on their phones;
- ✅ its reveal: **next** lights the correct option and adds a one-line explanation, then the following **next** continues the journey.

Stills are named by stop id (`stop-<id>`, `fly-<stop>-<moment>`), so inserting stops no longer renames them.

| # | Stop | 1080p | 4K | In-between frames |
|---|---|---|---|---|
| 1 | The human body | [still](stop-human-1920x1080.jpg) | [4K](stop-human-3840x2160.jpg) |  |
| 2 | Blood vessels | [still](stop-vessels-1920x1080.jpg) | [4K](stop-vessels-3840x2160.jpg) | [to the arm](fly-vessels-to-arm-1920x1080.jpg) |
| 3 | Blood flow | [still](stop-blood-flow-1920x1080.jpg) | [4K](stop-blood-flow-3840x2160.jpg) | [dive](fly-blood-flow-dive-1920x1080.jpg) · [lumen](fly-blood-flow-lumen-1920x1080.jpg) |
| 4 | Red blood cell | [still](stop-red-blood-cell-1920x1080.jpg) | [4K](stop-red-blood-cell-3840x2160.jpg) | [to the cell](fly-red-blood-cell-to-cell-1920x1080.jpg) |
| 5 | ❓ "What inside a red blood cell carries the oxygen?" | [still](stop-q-carrier-1920x1080.jpg) | [4K](stop-q-carrier-3840x2160.jpg) |  |
| 6 | Haemoglobin | [still](stop-haemoglobin-1920x1080.jpg) | [4K](stop-haemoglobin-3840x2160.jpg) | [dive](fly-haemoglobin-dive-1920x1080.jpg) · [membrane](fly-haemoglobin-membrane-1920x1080.jpg) · [crowd](fly-haemoglobin-crowd-1920x1080.jpg) · [arrive](fly-haemoglobin-arrive-1920x1080.jpg) |
| 7 | Oxygen binding | [still](stop-haem-o2-1920x1080.jpg) | [4K](stop-haem-o2-3840x2160.jpg) | [glass](fly-haem-o2-reveal-1920x1080.jpg) |
| 8 | Amino-acid sequence | [still](stop-sequence-1920x1080.jpg) | [4K](stop-sequence-3840x2160.jpg) | [unspool](fly-sequence-unspool-1920x1080.jpg) |
| 9 | ❓ "What if one amino acid in this chain were wrong?" | [still](stop-q-one-change-1920x1080.jpg) | [4K](stop-q-one-change-3840x2160.jpg) |  |
| 10 | One wrong amino acid | [still](stop-sickle-1920x1080.jpg) | [4K](stop-sickle-3840x2160.jpg) |  |
| 11 | Where the instructions live | [still](stop-erythroblast-1920x1080.jpg) | [4K](stop-erythroblast-3840x2160.jpg) | [rewind](fly-erythroblast-rewind-1920x1080.jpg) · [rewind 2](fly-erythroblast-rewind2-1920x1080.jpg) · [marrow](fly-erythroblast-marrow-1920x1080.jpg) |
| 12 | DNA | [still](stop-dna-1920x1080.jpg) | [4K](stop-dna-3840x2160.jpg) | [into the nucleus](fly-dna-into-nucleus-1920x1080.jpg) · [chromatin](fly-dna-chromatin-1920x1080.jpg) · [nucleosomes](fly-dna-nucleosomes-1920x1080.jpg) |
| **13** | **☑️ Checkpoint: "What characteristics describe a gene?"** | [still](stop-q-gene-1920x1080.jpg) | [4K](stop-q-gene-3840x2160.jpg) |  |
| **14** | **✅ Answer: D · All of these are correct** | [still](stop-a-gene-1920x1080.jpg) | [4K](stop-a-gene-3840x2160.jpg) |  |
| 15 | ❓ "One strand reads A T G G T G. What does the other strand read?" | [still](stop-q-pairing-1920x1080.jpg) | [4K](stop-q-pairing-3840x2160.jpg) |  |
| 16 | Base pairs | [still](stop-base-pairs-1920x1080.jpg) | [4K](stop-base-pairs-3840x2160.jpg) |  |
| **17** | **☑️ Checkpoint: "What are the factors binding to the start of the gene called?"** | [still](stop-q-factors-1920x1080.jpg) | [4K](stop-q-factors-3840x2160.jpg) | [factors arrive](fly-q-factors-factors-arrive-1920x1080.jpg) |
| **18** | **✅ Answer: C · Transcription factors** | [still](stop-a-factors-1920x1080.jpg) | [4K](stop-a-factors-3840x2160.jpg) |  |
| **19** | **☑️ Checkpoint: "What is the molecule unzipping the DNA and copying one strand?"** | [still](stop-q-polymerase-1920x1080.jpg) | [4K](stop-q-polymerase-3840x2160.jpg) | [polymerase lands](fly-q-polymerase-polymerase-lands-1920x1080.jpg) · [copying](fly-q-polymerase-copying-1920x1080.jpg) |
| **20** | **✅ Answer: D · RNA polymerase** | [still](stop-a-polymerase-1920x1080.jpg) | [4K](stop-a-polymerase-3840x2160.jpg) |  |
| **21** | **☑️ Checkpoint: "What is RNA polymerase synthesizing?"** | [still](stop-q-product-1920x1080.jpg) | [4K](stop-q-product-3840x2160.jpg) |  |
| **22** | **✅ Answer: mRNA** | [still](stop-a-product-1920x1080.jpg) | [4K](stop-a-product-3840x2160.jpg) |  |
| 23 | Transcription | [still](stop-transcription-1920x1080.jpg) | [4K](stop-transcription-3840x2160.jpg) |  |
| **24** | **☑️ Checkpoint: "mRNA is made by complementary base pairing. If the template DNA sequence is TAGCCA, what is the mRNA sequence?"** | [still](stop-q-template-1920x1080.jpg) | [4K](stop-q-template-3840x2160.jpg) |  |
| **25** | **✅ Answer: D · AUCGGU** | [still](stop-a-template-1920x1080.jpg) | [4K](stop-a-template-3840x2160.jpg) |  |
| **26** | **☑️ Checkpoint: "Where does transcription take place in the cell?"** | [still](stop-q-where-1920x1080.jpg) | [4K](stop-q-where-3840x2160.jpg) |  |
| **27** | **✅ Answer: B · Nucleus** | [still](stop-a-where-1920x1080.jpg) | [4K](stop-a-where-3840x2160.jpg) |  |
| 28 | ❓ "Has a protein been made yet?" | [still](stop-q-protein-yet-1920x1080.jpg) | [4K](stop-q-protein-yet-3840x2160.jpg) |  |
| 29 | mRNA leaves the nucleus | [still](stop-mrna-export-1920x1080.jpg) | [4K](stop-mrna-export-3840x2160.jpg) | [release](fly-mrna-export-release-1920x1080.jpg) · [to the pore](fly-mrna-export-to-pore-1920x1080.jpg) |
| 30 | Ribosome | [still](stop-ribosome-1920x1080.jpg) | [4K](stop-ribosome-3840x2160.jpg) | [ribosome assembles](fly-ribosome-assembly-1920x1080.jpg) |
| 31 | ❓ "The first codon is AUG. Which amino acid does it bring?" | [still](stop-q-first-codon-1920x1080.jpg) | [4K](stop-q-first-codon-3840x2160.jpg) |  |
| 32 | Translation | [still](stop-translation-1920x1080.jpg) | [4K](stop-translation-3840x2160.jpg) | [elongation](fly-translation-elongation-1920x1080.jpg) |
| 33 | DNA → RNA → protein | [still](stop-folding-1920x1080.jpg) | [4K](stop-folding-3840x2160.jpg) | [fold](fly-folding-fold-1920x1080.jpg) · [fold 2](fly-folding-fold2-1920x1080.jpg) · [assemble](fly-folding-assemble-1920x1080.jpg) |

The 4K stills are native 4K renders. On the M4 Air, a 4K screen gets an upscaled render of about 1080p class; see Performance below.

## Transcription checkpoints (new, for approval)

Thomas asked for six checkpoints, adapted from the checkpoint style of HHMI BioInteractive's "DNA Transcription (Basic Detail)" animation. They keep the same teaching points in our own presentation; no HHMI artwork, animation or layout is used. Their licence is recorded in [visual/CREDITS.md](../../visual/CREDITS.md).

At each one:

1. The picture freezes and dims.
2. A card shows the question and lettered options (A–D), so students can answer on their phones.
3. **next** reveals the answer: the correct option lights green with a tick, the others dim, and a one-line explanation appears.
4. The following **next** continues the journey.

The picture's own labels are hidden while a card is up, so nothing gives the answer away. A reveal can add the label that names the answer in the scene, for example "RNA polymerase".

| # | Where in the journey | Question | Options | Answer and explanation |
|---|---|---|---|---|
| 1 | After the DNA stop introduces the β-globin gene | What characteristics describe a gene? | A Consists of As, Ts, Cs and Gs · B Contains instructions to make a protein · C A portion of DNA from the genome · D All of these are correct | **D.** A gene is a stretch of the genome’s DNA, written in A, T, C and G, that holds the instructions for a protein. |
| 2 | New scene: transcription factors fly in and bind the promoter | What are the factors binding to the start of the gene called? | A RNA polymerase · B Gene · C Transcription factors | **C.** One cell holds over 3 billion base pairs and about 20,000 genes: transcription factors find and bind the gene to be used. The label "Transcription factors" appears on reveal. |
| 3 | Mid-transcription: the polymerase has landed and is copying | What is the molecule unzipping the DNA and copying one strand? | A Transcription factors · B DNA polymerase · C Ribosome · D RNA polymerase | **D.** RNA polymerase unzips the DNA and copies one strand into RNA. The label "RNA polymerase" appears. |
| 4 | Same moment, immediately after | What is RNA polymerase synthesizing? | none (open answer) | **mRNA.** “Polymer” means a chain of single units: here the chain is RNA, messenger RNA. The label "mRNA" appears. |
| 5 | At the transcription stop | mRNA is made by complementary base pairing. If the template DNA sequence is TAGCCA, what is the mRNA sequence? | A ACCGAT · B ATCGGT · C TAGCCA · D AUCGGU | **D.** C pairs with G, T pairs with A, but A pairs with U in RNA. The card shows *Template strand (DNA) 3′ TAGCCA 5′* above *mRNA 5′ ?????? 3′*, filled with AUCGGU on reveal. The 3D template strand is labelled "Template strand". |
| 6 | Closing transcription, before "Has a protein been made yet?" | Where does transcription take place in the cell? | A Cytoplasm · B Nucleus | **B.** DNA stays protected in the nucleus; the mRNA carries the message out. |

**The new scene for checkpoint 2.** Three stylised transcription factors (green) fly in and bind the HBB promoter at its **real** sequence boxes, positions relative to the transcription start:

- the CACCC box (−90 to −86);
- the CCAAT box (−76 to −72);
- the TATA box (CATAAAA, −32 to −26).

The positions come from our NG_059281.1 sequence. RNA polymerase then lands beside them at the transcription start, and the factors stay bound while it copies. Like the polymerase, the factor shapes are stylised, not atomic structures ([visual/assets/machines/CREDITS.md](../../visual/assets/machines/CREDITS.md)).

**Checks on this branch:**

- **Advance test.** `npm run test:advance` was run across all 33 stops: **all passed**. Every stop got one press of next (1 → 33), then previous all the way back: 64 of 64 landed on the adjacent stop and stayed still for 10 s. The test also covered a held key, three quick presses and a mid-flight reversal. It sent 64 single `applyState` stage changes, each held 10 s, and one `applyState` jump.
- **Performance**, measured while other apps on the Mac were busy (load average about 18):
  - Every new checkpoint stop and every transition into one held **60 fps at 4K adaptive** (p95 ≤ 17.9 ms).
  - The contention dragged down the unchanged blood/haemoglobin fly-ins, to 40–55 fps at 4K. Those ran at 60 fps on the last clean run.
  - Re-run `npm run capture:perf` with other apps closed before the lesson.

**Needs your judgement (checkpoints):**

1. **Explanations 1 and 3 are mine.** You gave explanations for checkpoints 2, 4, 5 and 6 only. Please check the wording for 1 ("A gene is a stretch of the genome’s DNA…") and 3 ("RNA polymerase unzips the DNA and copies one strand into RNA.").
2. **Checkpoint 4 has no options.** None were given, so the card shows an open "Answer: mRNA" reveal. Add options (for example DNA / mRNA / Protein / Amino acids) if your phone tool needs multiple choice.
3. **"Over 3 billion base pairs … in one cell."** About 3.1 billion is one copy of the genome. A body cell carries two copies, about 6.2 billion, so the sentence is true but understated. Keep it, or say "over 6 billion base pairs (two copies of 3 billion)"?
4. **Phone answering.** The page shows lettered options only; it does not collect answers. Use your usual phone poll tool with A–D. A built-in phone voting system would need a local network server, so it is not offline-only, and is a separate decision.
5. **Spelling.** "Synthesizing" is kept as you wrote it; the rest of the deck uses British spelling (haemoglobin). Change it to "synthesising"?
6. **Count of question stops.** From the DNA stop to the mRNA leaving the nucleus, 14 of the 18 stops are now question or answer stops. Is that density right for the lesson? Checkpoint 5 practises the same skill as the existing open question "One strand reads ATGGTG", so one of the two could go.
7. **The licence condition** (see CREDITS): the adapted question text is under CC BY-NC-SA 4.0. That means non-commercial use, credit to HHMI BioInteractive, and the same licence if you share the questions on.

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

### Interactive questions and checkpoints

- **Five open questions** (❓). Each freezes ambient motion, dims the picture by 55 % and shows a large question card. **next** reveals the answer by flying to the following stop.
- **Six transcription checkpoints** (☑️ → ✅), described in the next section. Each is two stops: the question with its options, then the reveal.
- **←** always returns one stop, back to the question.
- To Phase 1 these are ordinary stages: `applyState({stage})` covers stages 1–33.

### Unchanged contract

`window.presentation.applyState({stage, yaw, pitch, scale, x, y, frozen})` is unchanged. Phase 1 gestures can drive every stop.

`state()` also returns `id`, `question` (true at an open question or a checkpoint) and `reveal` (true at a checkpoint's answer stop).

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
  - `web/controls.js` has `last = 11`. The journey now has **33** stops (21 before the checkpoints).
  - Phase 2 does not touch Phase 1, so the cap still needs to change to 33 there.
  - Until it does, gestures cannot advance beyond stop 11 (the erythroblast).
- **Question-stop freeze is separate from `frozen`.**
  - The question-stop freeze is built into the scene and lifts when the stage advances.
  - Phase 1's `frozen` still means "pause ambient motion, block actions except resume".
