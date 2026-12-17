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
  - The journey:
    - opening: human body → blood vessels → blood flow;
    - the approved red cell → haemoglobin → sequence section;
    - closing: erythroblast in bone marrow → DNA → transcription → mRNA export → translation → haemoglobin;
    - five interactive question stops.
  - Stills, video and 12 judgement items are in [docs/journey/JOURNEY.md](docs/journey/JOURNEY.md).
  - **Stage-advance fix.** Thomas found that one press of next flew on through the stops to the end. **One input now moves exactly one stop and holds there.** Details are under the Phase 2 handoff below.

- **PR #7 merged the 21-stop integration.** The follow-up on `integration/journey-rooms` uses Thomas’s unchanged `questions/questions.json` for screen and phone. The five existing holds default to Q-A1 through Q-A5. The presenter can select any of the 11 records at a hold. PR #8 and its proposed 33-stop sequence await Thomas’s approval.
- **Local verification** covered 12 simulated students across 11 questions. All 132 votes counted, 121 duplicate attempts were rejected, and saved choices survived reconnects. Phone responses withheld the answer until advance. Counts stayed on the presenter. See `INTEGRATION.md` for the simulation limits. The cloud room is packaged and has no live deployment yet.

## Next actions

1. Confirm cloud deployment approval before the trial with student phones on mobile data.
2. Thomas retests on extended displays with the room checklist, including back-row QR scanning, a Wi-Fi-off cold start, real gestures, speech and a network interruption. Confirm the text contexts and the intended codon chart with Claude.
3. Keep this branch unmerged until Thomas retests. Only after separate approval of PR #8 should the stage cap and automatic question mapping change.

## Phase 1 evidence

Thomas replaced stage navigation after occlusion caused repeated room failures. The presenter now shows separate down and up counts, elapsed hold time and neutral lockout. The Friday commands and keyboard controls remain available. See the [test report](PHASE1.md) and [credits](CREDITS.md).

- **Room test (Thomas).** All gestures were detected. Thomas resets by opening both hands until the status shows Idle. The full room sheet and the offline mock lesson are still to be recorded.

- All 18 automated unit tests passed. Simulated holds gave exactly 10 single advances and 10 single moves back. Both 499 ms points were rejected. A separate 120-second simulation of teaching movements including single-hand pointing produced zero stage changes.
- Local Vosk matched 70/70 synthetic commands. Two minutes of synthetic Cantonese and English produced zero executions. A synthetic microphone trial advanced one stage through the complete audio path.
- Headless Chrome passed the two-window test with simulated devices and external requests blocked. A Wi-Fi-off cold start remains outstanding.

## Phase 2 handoff

- **21 stops**, listed in [visual/README.md](visual/README.md#the-21-stops). Five of them are question stops: the picture freezes and a card appears; the next advance reveals the answer.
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
    - next once per stop, 1 → 21, with a 10 s hold each, then previous all the way back;
    - a held key;
    - three quick presses;
    - a mid-flight reversal;
    - 40 single `applyState` stage changes, each with a 10 s hold;
    - an `applyState` jump.
- **Integration.**
  - The page exposes `window.presentation.applyState({stage, yaw, pitch, scale, x, y, frozen})` for stages 1–21.
  - The integrated stage uses the visual’s vendored Three.js r187. The control fixture’s r180 dependency was removed.

## Parallel work

Claude has the [manual redesign brief](prompts/PROMPT_CLAUDE_MANUAL.md). Muse reviews the manual and visual drafts. The 17 December lesson is planned separately without the gesture system.
