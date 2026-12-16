# STATUS — Gesture-Controlled 3D Presentation

Updated 16 December 2026

## Where we are

- **Phase 0 complete.** Thomas approved the work split and the amended clutch and pan controls. See the [kickoff brief](KICKOFF_BRIEF.md) and [locked controls](SPEC_CONTROLS.md).
- **Phase 1 awaits Thomas's physical retest. The gate has not passed.** The earlier viewer and previous gesture revisions were merged in PRs #1 and #3. The new controls on `phase1/control-blocker` replace the unreliable palms gesture entirely. Hold both index fingers down for 500 ms for next or up for 500 ms for previous. Keep this branch unmerged pending Thomas’s retest.
- **Phase 2 visual slice merged. Direction approval pending.** Thomas merged [PR #2](https://github.com/thomastototo2009-ai/presentation-system/pull/2) into `main` at `0853ddd`. Thomas must approve the visual direction before the team builds the full journey. The [visual slice](visual/README.md) and the [Phase 1 control viewer](README.md#phase-1-on-macos) still run separately.

## Next actions

1. Thomas follows the [physical retest steps](PHASE1.md#room-retest-after-the-control-fixes). Try ten down holds, ten up holds, short points, sustained points and a direct reversal without neutral. Include single-hand pointing during two minutes of natural teaching. Save the presenter log after any miss or false trigger.
2. Thomas completes the [room sheet](PHASE1.md) on extended displays. Record distance, lighting, lag, misses and wrong actions. The offline mock lesson must show no accidental movement or navigation during walking and natural teaching, no noticeable stutter and no presenter controls on the audience screen. Codex addresses failures and Muse reviews the results.
3. Thomas reviews the [Phase 2 stills, video and 12 direction questions](docs/direction/DIRECTION.md) at presentation size and approves the direction or requests revisions. Keep the full journey on hold pending approval.

## Phase 1 evidence

Thomas replaced stage navigation after occlusion caused repeated room failures. The presenter now shows separate down and up counts, elapsed hold time and neutral lockout. The Friday commands and keyboard controls remain available. See the [test report](PHASE1.md) and [credits](CREDITS.md).

- All 18 automated unit tests passed. Simulated holds gave exactly 10 single advances and 10 single moves back. Both 499 ms points were rejected. A separate 120-second simulation of teaching movements including single-hand pointing produced zero stage changes.
- Local Vosk matched 70/70 synthetic commands. Two minutes of synthetic Cantonese and English produced zero executions. A synthetic microphone trial advanced one stage through the complete audio path.
- Headless Chrome passed the two-window test with simulated devices and external requests blocked. Physical validation of the fixes and a Wi-Fi-off cold start remain outstanding.

## Phase 2 handoff

- The five stops are blood flow → red blood cell → haemoglobin → oxygen binding → β-chain sequence. The [asset credits](visual/assets/hemoglobin/CREDITS.md) record PDB 2DN1 under CC0.
- The [visual benchmark](visual/README.md) reports 60 fps on the M4 in headless Chrome at 1080p and with adaptive rendering on a 4K display. The latter uses a lower internal resolution.
- For future integration, the slice exposes `window.presentation.applyState({stage, yaw, pitch, scale, x, y, frozen})`. The slice vendors Three.js r187 and Phase 1 pins 0.180.0. Use the slice's vendored copy for the integrated stage.
- Human body to vessels and the DNA scene remain unbuilt. Verify the DNA source and licence before download. The [research summary](research/VOICE_AND_ASSETS_SUMMARY.md) covers voice, assets and the developing red cell context for transcription.

## Parallel work

Claude has the [manual redesign brief](prompts/PROMPT_CLAUDE_MANUAL.md). Muse reviews the manual and visual drafts. The 17 December lesson is planned separately without the gesture system.
