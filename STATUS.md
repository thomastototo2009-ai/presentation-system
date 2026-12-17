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

- **Integration.** PR #7 remains the 21-stop baseline on main. The unmerged follow-up `integration/journey-rooms-38` is based on PR #8 at `905ced5`. All 38 stops now use the same controls. The visual owns every card and figure. The presenter adds a QR invitation, shows vote counts privately and supports optional local background music. No audio is included.
- **Two-part controls.** The stop cap follows the scene list. The read-only preview found 61 Part 1 and 11 Part 2 stops. Pipette rotation and zoom work on the draft camera. Thomas approved the open-left-palm and descending-right-pinch gesture. Mode, plunger and P200 volume reach the stage API. Claude’s draft still uses scripted instrument values. The presenter supports private rehearsal, a separate tenths display, a decimal readout and range refusal.
- **Local checks.** Root tests passed 35/35. Local Vosk recognised 120/120 synthetic commands with no false triggers in two minutes of mixed teaching speech. The local MP3 loop, fades and ducking passed muted browser checks. On both the 38-stop build and the 72-stop preview, the Worker counted 132 votes from 12 simulated students across 11 questions and rejected all 121 duplicates per run. Rejoins, hands-up fallback and reveal privacy passed. See `INTEGRATION.md` for limits and timing. The close-retry and reveal distribution tests passed on both builds.
- **Cloud room live.** Thomas approved deployment on 17 December 2026. The Worker, Durable Object and student page are live. The Mac integration presenter is configured through ignored local settings. A real QR scan and answer over Thomas’s phone hotspot reached the presenter. Final counts appeared on the stage only at reveal. Closing removed the room. The public code-entry test verified host permissions, duplicate rejection, reload recovery and the phone reveal. A second physical test measured 1.75 s from opening the link to joining and about 0.35 s from tapping an answer to the presenter update. Thomas confirmed the Mac used a separate internet connection, the phone used cellular data with Wi-Fi off, and the phone showed C and the explanation. See `INTEGRATION.md` for timing and test conditions.

## Next actions

1. Claude connects the live `state.pipette` values documented in `INTEGRATION.md` to the instrument animation. Repeat the read-only preview checks against that revision.
2. Thomas retests on extended displays. Check the P200 controls, questions, reveals, real gestures, Friday commands with music, physical Wi-Fi-off cold start and two minutes of natural teaching. Record accidental moves, tracking rate and any stutter, especially near stops 35–36.
3. Check scanning from the back row with several phones. Interrupt connectivity and verify hands-up fallback and recovery.
4. Keep the integration branch and PR #8 unmerged until Thomas retests and approves.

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
- **Performance.** The [visual benchmark](visual/README.md) reports 60 fps on the M4 in headless Chrome across all 21 stops and transitions, at 1080p and with adaptive rendering on a 4K display (lower internal resolution). The latest integrated 38-stop run averaged 60.0 browser frames/s in headless Chrome with simulated devices. Confirm on the physical setup.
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
