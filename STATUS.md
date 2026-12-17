# STATUS — Gesture-Controlled 3D Presentation

Updated 17 December 2026

## Where we are

- **Phase 0 complete.** Thomas approved the work split and the amended clutch and pan controls. See the [kickoff brief](KICKOFF_BRIEF.md) and [locked controls](SPEC_CONTROLS.md).
- **Phase 1 stage navigation is now two-hand pointing. Thomas has room-tested it.** The earlier viewer and gesture revisions were merged in PRs #1, #3 and #4.
  - The palms gesture (合十) is abandoned.
  - Point both index fingers **down** and hold for 500 ms for **next**; point both **up** and hold for 500 ms for **previous**.
  - In the room test, all gestures were detected.
  - To reset between gestures, Thomas opens both hands until the status shows **Idle**.
- **Visual history.** Thomas approved the original direction and the earlier 21-stop journey on main. PR #8 added the question checkpoints. PR #9 extended that version into the two-part lesson. Both are integrated only on `integration/journey-rooms-38`.
  - Thomas approved all 11 questions (Q-A1 to Q-A5, Q-B1 to Q-B6). Every one is multiple choice: the picture freezes, the card shows options A–D, and **next** reveals the correct option and its reveal line.
  - **One shared file is the single source of truth:** `visual/content/questions.json`, read through `visual/content/questions.mjs`. Phones get `studentView` (no key); `revealView` is released only at the reveal stop.
  - Two fixes from Thomas's first review: Q-B5's phone text no longer carries a stage direction, and the DNA stop now labels the pink core "Histone proteins" and points "DNA wrapped around" at the DNA.
  - Both pairing questions are kept as a callback: Q-A3 (DNA to DNA) and Q-B5 (DNA to mRNA). Q-A5 shows a full codon chart.
  - A scene shows transcription factors binding the real HBB promoter boxes (Q-B2).
  - Q-B1 to Q-B6 are adapted from HHMI BioInteractive (CC BY-NC-SA 4.0, recorded in [visual/CREDITS.md](visual/CREDITS.md)).
  - Review: [docs/journey/JOURNEY.md](docs/journey/JOURNEY.md#questions-approved-set-for-retest).
- **Two-part integration.** The integration branch includes PR #8 and PR #9. Main remains unchanged. The default journey follows all 72 stops in the scene list. The final Part 1 stop holds for the break. One advance enters the first Part 2 stop.
- **Approved visuals.** Thomas approved one lesson with a break, the repeater-style demonstration, 30% reverse residue and a red tenths window. Claude’s visual files remain unchanged.
- **Live P200.** The scene consumes the presenter’s mode, plunger and volume in `applyState`. The controls include the approved open left palm with a descending right pinch, Friday modes, keyboard and mouse. Whole microlitres and tenths have separate windows.
- **Cloud room live.** Thomas approved deployment on 17 December 2026. The Worker, Durable Object and student page are live. The Mac integration presenter is configured through ignored local settings. A real QR scan and answer over Thomas’s phone hotspot reached the presenter. Final counts appeared on the stage only at reveal. Closing removed the room. The public code-entry test verified host permissions, duplicate rejection, reload recovery and the phone reveal. A second physical test measured 1.75 s from opening the link to joining and about 0.35 s from tapping an answer to the presenter update. Thomas confirmed the Mac used a separate internet connection, the phone used cellular data with Wi-Fi off, and the phone showed C and the explanation. See `INTEGRATION.md` for timing and test conditions.
- **Integration checks.** Root tests passed 36/36. The renderer produced 142 single arrivals for 142 adjacent inputs and held the break for a simulated hour. The 12-student run counted 132 answers and rejected 121 duplicates. Synthetic Friday commands passed 120/120. Separate two-minute mixed-language speech and hand simulations caused zero unintended commands or navigation. The local track, ducking and missing-file fallback passed in Chrome.
- **Performance.** The isolated MacBook Air camera run averaged 59.90 fps with a fixed 1920 × 1080 stage. Nine frame intervals exceeded 33 ms. Tracking sampled a median 17 fps, with a stale result at 58 and low readings at 69 and 72. The simulated-camera run at the same resolution averaged 59.48 fps with seven stale readings at arrivals. Neither run sustained 60 fps throughout.
- **Room acceptance pending.** Thomas has not yet accepted the integrated build in the room. The earlier live phone timings above predate this build. See `INTEGRATION.md` for the current test conditions.

## Next actions

1. Thomas retests the integrated build on extended displays with the physical camera and microphone, local music and a Wi-Fi-off cold start. Test the break and P200 controls. See `INTEGRATION.md`.
2. Check the QR from the back row on several phones, including reconnect and hands-up fallback.
3. Leave main unchanged. Thomas owns the merge after the physical retest.

## Earlier Phase 1 evidence

Thomas replaced stage navigation after occlusion caused repeated room failures. The presenter now shows separate down and up counts, elapsed hold time and neutral lockout. The Friday commands and keyboard controls remain available. See the [test report](PHASE1.md) and [credits](CREDITS.md).

- **Room test (Thomas).** All gestures were detected. Thomas resets by opening both hands until the status shows Idle. The full room sheet and the offline mock lesson are still to be recorded.

- All 18 automated unit tests passed. Simulated holds gave exactly 10 single advances and 10 single moves back. Both 499 ms points were rejected. A separate 120-second simulation of teaching movements including single-hand pointing produced zero stage changes.
- Local Vosk matched 70/70 synthetic commands. Two minutes of synthetic Cantonese and English produced zero executions. A synthetic microphone trial advanced one stage through the complete audio path.
- Headless Chrome passed the two-window test with simulated devices and external requests blocked. A Wi-Fi-off cold start remains outstanding.

## Phase 2 handoff

- The stage uses the visual’s vendored Three.js r187. The presenter, display and room checks follow the checked-in scene list. The 11 questions and their reveals occupy 22 stops. Each question holds the model still until the presenter advances.
- **Asset licences** are recorded beside each asset:
  - PDB 2DN1 and 1BNA: CC0;
  - BodyParts3D 4.0: CC BY 4.0, **attribution required on the credits slide**;
  - NCBI RefSeq NG_059281.1 and NM_000518.5: no NCBI restrictions;
  - polymerase, ribosome, pore, tRNA and histones: stylised shapes made here.
  
  See [visual/CREDITS.md](visual/CREDITS.md).
- **Science guardrail.** Transcription is shown only in an erythroblast in bone marrow, never in a circulating red cell.
- **Stage advance.** The presenter owns keyboard, Friday and gesture navigation. A held key or a repeated same-direction input during a flight cannot queue another stop. Reversing returns to the departure stop. The stage holds until the next input. The presenter adds a private break cue at the end of Part 1.
- **Display contract.** The stage consumes `stage`, `yaw`, `pitch`, `scale`, `x`, `y` and `frozen` via `applyState`. The live P200 also receives `pipette.mode`, `plunger`, `volumeUL`, `indicator` and `tenths`. The visual derives its display digits from the volume. See `INTEGRATION.md` for the payload and room checklist.

## Parallel work

Claude has the [manual redesign brief](prompts/PROMPT_CLAUDE_MANUAL.md). Muse reviews the manual and visual drafts. The 17 December lesson is planned separately without the gesture system.
