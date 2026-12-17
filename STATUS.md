# STATUS — Gesture-Controlled 3D Presentation

Updated 17 December 2026

## Where we are

- **Phase 0 complete.** Thomas approved the work split and the amended clutch and pan controls. See the [kickoff brief](KICKOFF_BRIEF.md) and [locked controls](SPEC_CONTROLS.md).
- **Phase 1 stage navigation is now two-hand pointing. Thomas has room-tested it.** The earlier viewer and gesture revisions were merged in PRs #1, #3 and #4.
  - The palms gesture (合十) is abandoned.
  - Point both index fingers **down** and hold for 500 ms for **next**; point both **up** and hold for 500 ms for **previous**.
  - In the room test, all gestures were detected.
  - To reset between gestures, Thomas opens both hands until the status shows **Idle**.
- **Phase 2 full journey approved and merged.** Thomas approved the visual direction (PR #2) and then the full 21-stop journey, which was merged into `main` through [PR #6](https://github.com/thomastototo2009-ai/presentation-system/pull/6).
- **The approved question set is built, awaiting Thomas's retest.** It is on branch `phase2/transcription-checkpoints` ([PR #8](https://github.com/thomastototo2009-ai/presentation-system/pull/8)), unmerged. The journey now has 38 stops.
  - Thomas approved all 11 questions (Q-A1 to Q-A5, Q-B1 to Q-B6). Every one is multiple choice: the picture freezes, the card shows options A–D, and **next** reveals the correct option and its reveal line.
  - **One shared file is the single source of truth:** `visual/content/questions.json`, read through `visual/content/questions.mjs`. Phones get `studentView` (no key); `revealView` is released only at the reveal stop.
  - Two fixes from Thomas's first review: Q-B5's phone text no longer carries a stage direction, and the DNA stop now labels the pink core "Histone proteins" and points "DNA wrapped around" at the DNA.
  - Both pairing questions are kept as a callback: Q-A3 (DNA to DNA) and Q-B5 (DNA to mRNA). Q-A5 shows a full codon chart.
  - A scene shows transcription factors binding the real HBB promoter boxes (Q-B2).
  - Q-B1 to Q-B6 are adapted from HHMI BioInteractive (CC BY-NC-SA 4.0, recorded in [visual/CREDITS.md](visual/CREDITS.md)).
  - Review: [docs/journey/JOURNEY.md](docs/journey/JOURNEY.md#questions-approved-set-for-retest).
  - **Stage-advance fix (merged in PR #6).** One input moves exactly one stop and holds there. Thomas retested and confirmed it.

- **New: the two-part lesson is built, awaiting Thomas's retest.** It is on branch `phase2/two-part-lesson`, stacked on PR #8 and unmerged. The journey grows from 38 to 72 stops; all 38 are kept.
  - **Part 1 (theory) additions:** a short Griffith opening hook (credited correctly: Griffith 1928 found the transforming principle; Avery 1944 and Hershey–Chase 1952 showed it is DNA); promoter and TATA box; recruitment; initiation, elongation and termination; several polymerases; DNA vs RNA and their sugars; mRNA, tRNA and rRNA; RNA processing on the real HBB gene (cap, tail, spliceosome, lariats, alternative splicing, export); prokaryotes; translation initiation by scanning, P/A/E sites, the peptide bond (ribozyme), stop codon and release factor, recycling and the polysome.
  - **Part 2 (practical rehearsal), new:** one 3D micropipette, rotatable and zoomable by gesture: parts, mL and µL, the indicator, the range, and forward, reverse and repeat modes with liquid moving in and out of the tip.
  - **Live P200.** The stage now draws the pipette from Codex's live presenter values (integration/journey-rooms-38): plunger stops, mode, volume with a separate tenths window (020 + .2, 021 + .0), and liquid that follows the plunger. Nothing scripted moves the instrument once the presenter is connected. Codex's Part 2 test and an end-to-end presenter run pass; a real camera and display are still to be tried.
  - An audit of what PR #8 already covered came first; only the gaps were built. Review and judgement items: [docs/journey/JOURNEY.md](docs/journey/JOURNEY.md#two-part-lesson-new-for-thomas-to-retest).

- **Integration (PR #7) is merged into `main`.** Codex connected presenter controls to the 21-stop journey and added optional private phone answering.
  - The 21-stop audience scene uses the vendored r187 renderer unchanged. The presenter controls it through `applyState`. The five questions hold the view and support hands-up answers offline. A separate Worker build supports phone answering. Public deployment is pending approval.
- **Automated integration checks** passed on the M4. Two 1080p runs averaged 60.0 and 59.9 browser frames/s with synthetic devices. The second run reduced internal resolution to 1486 × 836 and dipped to 8 tracking fps. A later six-stop run dipped to 6 tracking fps. Check tracking under real load. Gesture replay drove the real model. A two-minute synthetic teaching sequence caused zero navigations. The local 12-student Worker trial covered reconnect, duplicate rejection, reveal and network loss. See [scope and limits](INTEGRATION.md).

## Next actions

1. **Thomas** retests the 11 approved questions on `phase2/transcription-checkpoints` ([PR #8](https://github.com/thomastototo2009-ai/presentation-system/pull/8)). The branch stays unmerged until Thomas approves.
2. **Thomas** retests the two-part lesson on `phase2/two-part-lesson` (stacked on PR #8), unmerged until Thomas approves. Answer its judgement items, starting with how repeat mode should work on the lab's pipettes.
3. **Codex** connects the room to the shared question file, raises the stage cap from 21 to 38 (72 with the two-part lesson), reads the new `part` field, drops the duplicate options overlay and updates the journey tests. See [the Codex notes](visual/README.md#for-codex-shared-questions). Until then the root `npm test` fails in `tests/journey.test.js` on this branch. Phase 2 deliberately did not touch `web/`, `room/` or `server.js`.
4. **Thomas** reviews the proposed choices and authorises an isolated cloud preview for the mobile-data trial.
5. **Thomas** retests on extended displays with real hands and speech, a physical Wi-Fi-off cold start and mobile-data phones. Record results against the [integration checklist](INTEGRATION.md) and [room sheet](PHASE1.md).
   - The offline mock lesson must show no accidental movement or navigation during walking and natural teaching, no noticeable stutter and no presenter controls on the audience screen.
6. **Codex** addresses failures and Muse reviews the results.

## Phase 1 evidence

Thomas replaced stage navigation after occlusion caused repeated room failures. The presenter now shows separate down and up counts, elapsed hold time and neutral lockout. The Friday commands and keyboard controls remain available. See the [test report](PHASE1.md) and [credits](CREDITS.md).

- **Room test (Thomas).** All gestures were detected. Thomas resets by opening both hands until the status shows Idle. The full room sheet and the offline mock lesson are still to be recorded.

- All 18 automated unit tests passed. Simulated holds gave exactly 10 single advances and 10 single moves back. Both 499 ms points were rejected. A separate 120-second simulation of teaching movements including single-hand pointing produced zero stage changes.
- Local Vosk matched 70/70 synthetic commands. Two minutes of synthetic Cantonese and English produced zero executions. A synthetic microphone trial advanced one stage through the complete audio path.
- Headless Chrome passed the two-window test with simulated devices and external requests blocked. A Wi-Fi-off cold start remains outstanding.

## Phase 2 handoff

- **38 stops** on the questions branch, listed in [visual/README.md](visual/README.md#the-38-stops): 16 scene stops and 11 questions, each a question stop followed by its reveal stop.
  
  At every question the picture freezes and the card shows options A–D; the next advance reveals the answer.
- **Asset licences** are recorded beside each asset:
  - PDB 2DN1 and 1BNA: CC0;
  - BodyParts3D 4.0: CC BY 4.0, **attribution required on the credits slide**;
  - NCBI RefSeq NG_059281.1 and NM_000518.5: no NCBI restrictions;
  - polymerase, ribosome, pore, tRNA and histones: stylised shapes made here.
  
  See [visual/CREDITS.md](visual/CREDITS.md).
- **Science guardrail.** Transcription is shown only in an erythroblast in bone marrow, never in a circulating red cell.
- **Performance.** The [visual benchmark](visual/README.md) reports 60 fps on the M4 in headless Chrome across all 21 stops and transitions, at 1080p and with adaptive rendering on a 4K display (lower internal resolution). Re-measured on mains power on 17 December at 4K adaptive: the 72-stop two-part version held 59.3–60.3 fps on every stop and transition (worst p95 18.3 ms; resolution steps down to 0.70, 1791×1007), including 60.0–60.1 fps at the Part 2 stops with live pipette state streaming in; the 38-stop version of PR #8 held 58.9–60.2 fps (worst p95 18.1 ms).
- **Stage advance: one input = one stop.** Thomas retested it on 16 December 2026 and confirmed one press = one stop.
  - **The cause.**
    - A held key auto-repeats.
    - Every press during a 4–8 s fly-to also counted, and moved the target one stop further each time.
    - Together these chained the journey on to the end.
  - **Now:**
    - a fly-to only ever covers one leg, between two adjacent stops, and then holds indefinitely;
    - auto-repeat keydowns are ignored;
    - extra presses in the same direction during a fly-to are ignored, not queued;
    - only an explicit opposite input interrupts a fly-to, returning to the stop it left;
    - an `applyState` stage change animates only the leg to that stage, and re-sent identical states never move anything;
    - a jump of several stages, such as Home, End or a non-adjacent stage, cuts to the neighbouring stop and flies only the last leg.
  - **The test** is `npm run test:advance`. It covers the following, and all pass:
    - next once per stop, with a 10 s hold each, then previous all the way back: 1 → 21 on the merged journey, and 1 → 38 with the questions (74 of 74);
    - a held key;
    - three quick presses;
    - a mid-flight reversal;
    - single `applyState` stage changes, each with a 10 s hold: 40 on the merged journey, 74 with the questions;
    - an `applyState` jump.
- **Integration.**
  - The page exposes `window.presentation.applyState({stage, yaw, pitch, scale, x, y, frozen})` for every stage.
  - The integrated stage uses the visual’s vendored Three.js r187. The control fixture’s r180 dependency was removed.

## Parallel work

Claude has the [manual redesign brief](prompts/PROMPT_CLAUDE_MANUAL.md). Muse reviews the manual and visual drafts. The 17 December lesson is planned separately without the gesture system.
