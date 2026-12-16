# STATUS — Gesture-Controlled 3D Presentation

Updated 16 December 2026 (Phase 2 full journey)

## Where we are

- **Phase 0 complete.** Thomas approved the work split and the amended clutch and pan controls. See the [kickoff brief](KICKOFF_BRIEF.md) and [locked controls](SPEC_CONTROLS.md).
- **Phase 1 awaits Thomas's physical retest. The gate has not passed.** The earlier viewer was merged in [PR #1](https://github.com/thomastototo2009-ai/presentation-system/pull/1) at `8a15632`. The prayer gesture fix is on `phase1/control-blocker` in [draft PR #3](https://github.com/thomastototo2009-ai/presentation-system/pull/3). Keep PR #3 unmerged pending Thomas’s retest. The latest change recognises prayer-style contact (合十) from close wrists and upward fingers, including partial occlusion. Wait for the 500 ms hold to arm, then separate within 3 seconds.
- **Phase 2 full journey built. Awaiting Thomas's approval.** Thomas approved the visual direction (PR #2, merged). The full 21-stop journey is on branch `phase2/full-journey`, in an **unmerged PR**:
  - opening: human body → blood vessels → blood flow;
  - the approved red cell → haemoglobin → sequence section;
  - closing: erythroblast in bone marrow → DNA → transcription → mRNA export → translation → haemoglobin;
  - five interactive question stops.
  
  Stills, video and 12 judgement items are in [docs/journey/JOURNEY.md](docs/journey/JOURNEY.md).

## Next actions

1. Thomas follows the [physical retest steps](PHASE1.md#room-retest-after-the-control-fixes) with the built-in camera. Retest 合十 first, including one hand hiding the other, brief touches, delayed opening and neutral lockout. Check for false arming while teaching. Save the presenter log immediately after a miss. Also verify the left-fist clutch and roof triangle.
2. Thomas completes the [room sheet](PHASE1.md) on extended displays. Record distance, lighting, lag, misses and wrong actions. The offline mock lesson must show no accidental movement or navigation during walking and natural teaching, no noticeable stutter and no presenter controls on the audience screen. Codex addresses failures and Muse reviews the results.
3. Thomas reviews the [full-journey stills, video and judgement items](docs/journey/JOURNEY.md) at presentation size, then approves or requests revisions. The PR stays unmerged until he approves.
4. **Codex:** raise the Phase 1 stage cap from 11 to 21 (`web/controls.js`, `last = 11`), so gestures reach every stop. The Phase 2 branch deliberately does not touch Phase 1 files.

## Phase 1 evidence

Thomas reported reversed hands, failed triangle resets and rigid opening timing during the first room trial. Thomas later reported that next stage still failed in the prayer pose. The revised presenter highlights arming and counts down the opening window. Logs include hand count, wrist gap, finger directions and timing. A single edge-on hand can indicate occlusion, but advancing requires two separated hands. See the [test report](PHASE1.md) and [credits](CREDITS.md).

- All 20 automated tests passed, including ten simulated single advances with occlusion and zero movement in two simulated idle minutes.
- Local Vosk matched 70/70 synthetic commands. Two minutes of synthetic Cantonese and English produced zero executions. A synthetic microphone trial advanced one stage through the complete audio path.
- Headless Chrome passed the two-window test with simulated devices and external requests blocked. Physical validation of the fixes and a Wi-Fi-off cold start remain outstanding.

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
- **Integration.**
  - The page exposes `window.presentation.applyState({stage, yaw, pitch, scale, x, y, frozen})` for stages 1–21.
  - The page vendors Three.js r187; Phase 1 pins 0.180.0. Use the page's vendored copy for the integrated stage.

## Parallel work

Claude has the [manual redesign brief](prompts/PROMPT_CLAUDE_MANUAL.md). Muse reviews the manual and visual drafts. The 17 December lesson is planned separately without the gesture system.
