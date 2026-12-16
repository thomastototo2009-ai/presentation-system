# STATUS — Gesture-Controlled 3D Presentation

Updated 16 December 2026

## Where we are

- **Phase 0 complete.** Thomas approved the work split and the amended clutch and pan controls. See the [kickoff brief](KICKOFF_BRIEF.md) and [locked controls](SPEC_CONTROLS.md).
- **Phase 1 stage navigation is now two-hand pointing. Thomas has room-tested it.** The earlier viewer and gesture revisions were merged in PRs #1, #3 and #4.
  - The palms gesture (合十) is abandoned.
  - Point both index fingers **down** and hold for 500 ms for **next**; point both **up** and hold for 500 ms for **previous**.
  - In the room test, all gestures were detected.
  - To reset between gestures, Thomas opens both hands until the status shows **Idle**.
- **Phase 2 full journey approved and merged.** Thomas approved the visual direction (PR #2) and then the full 21-stop journey, which was merged into `main` through [PR #6](https://github.com/thomastototo2009-ai/presentation-system/pull/6).
- **Six transcription checkpoints built, awaiting Thomas's approval.** They are on branch `phase2/transcription-checkpoints`, unmerged. They take the journey to 33 stops.
  - Each checkpoint freezes the picture and shows a question with lettered options for phone answers. **next** reveals the correct option with a one-line explanation.
  - A new scene shows transcription factors binding the real HBB promoter boxes.
  - The questions are adapted from HHMI BioInteractive (CC BY-NC-SA 4.0, recorded in [visual/CREDITS.md](visual/CREDITS.md)).
  - Review: [docs/journey/JOURNEY.md](docs/journey/JOURNEY.md#transcription-checkpoints-new-for-approval).
  - The journey:
    - opening: human body → blood vessels → blood flow;
    - the approved red cell → haemoglobin → sequence section;
    - closing: erythroblast in bone marrow → DNA → transcription → mRNA export → translation → haemoglobin;
    - five interactive question stops.
  - Stills, video and 12 judgement items are in [docs/journey/JOURNEY.md](docs/journey/JOURNEY.md).
  - **Stage-advance fix.** Thomas found that one press of next flew on through the stops to the end. **One input now moves exactly one stop and holds there.** Details are under the Phase 2 handoff below.

## Next actions

1. **Thomas** reviews the six transcription checkpoints (stills, video, 7 judgement items) and approves or requests changes. The branch stays unmerged until then.
2. **Thomas** completes the [room sheet](PHASE1.md) on extended displays.
   - Record distance, lighting, lag, misses and wrong actions.
   - The offline mock lesson must show:
     - no accidental movement or navigation during walking and natural teaching;
     - no noticeable stutter;
     - no presenter controls on the audience screen.
   - Codex addresses failures and Muse reviews the results.
3. **Codex** raises the Phase 1 stage cap from 11 to 33 (`web/controls.js`, `last = 11`), so gestures reach every stop. It was 21 before the checkpoints. Phase 2 deliberately did not touch Phase 1 files.

## Phase 1 evidence

Thomas replaced stage navigation after occlusion caused repeated room failures. The presenter now shows separate down and up counts, elapsed hold time and neutral lockout. The Friday commands and keyboard controls remain available. See the [test report](PHASE1.md) and [credits](CREDITS.md).

- **Room test (Thomas).** All gestures were detected. Thomas resets by opening both hands until the status shows Idle. The full room sheet and the offline mock lesson are still to be recorded.

- All 18 automated unit tests passed. Simulated holds gave exactly 10 single advances and 10 single moves back. Both 499 ms points were rejected. A separate 120-second simulation of teaching movements including single-hand pointing produced zero stage changes.
- Local Vosk matched 70/70 synthetic commands. Two minutes of synthetic Cantonese and English produced zero executions. A synthetic microphone trial advanced one stage through the complete audio path.
- Headless Chrome passed the two-window test with simulated devices and external requests blocked. A Wi-Fi-off cold start remains outstanding.

## Phase 2 handoff

- **33 stops**, listed in [visual/README.md](visual/README.md#the-33-stops):
  - 5 open question stops;
  - 6 checkpoints, each followed by its reveal stop.
  
  At every question or checkpoint the picture freezes and a card appears; the next advance reveals the answer.
- **Asset licences** are recorded beside each asset:
  - PDB 2DN1 and 1BNA: CC0;
  - BodyParts3D 4.0: CC BY 4.0, **attribution required on the credits slide**;
  - NCBI RefSeq NG_059281.1 and NM_000518.5: no NCBI restrictions;
  - polymerase, ribosome, pore, tRNA and histones: stylised shapes made here.
  
  See [visual/CREDITS.md](visual/CREDITS.md).
- **Science guardrail.** Transcription is shown only in an erythroblast in bone marrow, never in a circulating red cell.
- **Performance.** The [visual benchmark](visual/README.md) reports 60 fps on the M4 in headless Chrome across all 21 stops and transitions, at 1080p and with adaptive rendering on a 4K display (lower internal resolution).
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
    - next once per stop, with a 10 s hold each, then previous all the way back: 1 → 21 on the merged journey, and 1 → 33 with the checkpoints (64 of 64);
    - a held key;
    - three quick presses;
    - a mid-flight reversal;
    - single `applyState` stage changes, each with a 10 s hold: 40 on the merged journey, 64 with the checkpoints;
    - an `applyState` jump.
- **Integration.**
  - The page exposes `window.presentation.applyState({stage, yaw, pitch, scale, x, y, frozen})` for stages 1–33.
  - The `presentation:stop` event carries each checkpoint's question, options and correct answer, for a future phone-poll link.
  - The page vendors Three.js r187; Phase 1 pins 0.180.0. Use the page's vendored copy for the integrated stage.

## Parallel work

Claude has the [manual redesign brief](prompts/PROMPT_CLAUDE_MANUAL.md). Muse reviews the manual and visual drafts. The 17 December lesson is planned separately without the gesture system.
