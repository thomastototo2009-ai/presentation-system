# STATUS — Gesture-Controlled 3D Presentation

Updated: 2026-12-16 (first room feedback addressed, awaiting physical retest)

## Where we are
- Phase 0 (decisions + feasibility) DONE. Work split approved 2026-12-16.
- Phase 1 viewer implemented on phase1/control-blocker after the approved clutch and pan amendment (7b85de7). Gate not passed. Awaiting real-room acceptance. See [launch guide](README.md#phase-1-on-macos), [evidence and room sheet](PHASE1.md) and [credits](CREDITS.md).
- VM-side research DONE 2026-12-16: voice + assets summary at research/VOICE_AND_ASSETS_SUMMARY.md (Vosk first for offline English voice; PDB 2DN1/2DN2 CC0 haemoglobin, BodyParts3D CC BY 4.0 anatomy, procedural vessels/RBC/DNA; transcription must be shown in a developing red cell in bone marrow, not a mature RBC).

## Locked decisions
See KICKOFF_BRIEF.md and SPEC_CONTROLS.md. Do not redesign them; if a locked decision blocks you, report and stop.

## First room trial
Thomas reported swapped hands, no triangle reset and overly rigid opening timing. The same draft branch now corrects the mirrored labels, checks the roof and horizontal thumb shape, and opens a fixed 3 s window after 500 ms of contact. The presenter has separate live gesture rows and a local distance log for failed attempts. See [retest steps](PHASE1.md#room-retest-after-the-control-fixes).

## Mac software checks
- 15/15 automated tests passed, including ten simulated single advances and zero motion in two simulated idle minutes.
- Local Vosk selected. Synthetic audio produced 70/70 correct command matches and zero executions in 120 seconds of mixed Cantonese and English. A synthetic microphone recording advanced one stage through the complete audio path.
- Headless Chrome passed the two-window test with simulated devices and external requests blocked. Synthetic worker outputs also verified live feedback, exported distances, reset and delayed navigation. Room acceptance and Wi-Fi-off cold start remain unverified.

## Next actions
1. Thomas checks hand labels, the reference triangle and delayed opening first, then runs the room sheet with the built-in camera and extended display, recording lighting, distance, lag, wrong actions and misses. Save the presenter log.
2. Review any failures, tune thresholds if needed and repeat. Muse reviews the Phase 1 report and branch. Keep later phases gated until Thomas accepts the live mock lesson.

## Parallel work
Thomas requested early visual direction and a manual redesign from Claude. Muse reviews both drafts. The 17 December lesson is planned separately without the gesture system. See the manual brief in prompts/PROMPT_CLAUDE_MANUAL.md.

## Gates
Phase 1 gate: mock lesson on the Mac with natural talk + walking, zero accidental navigation, no noticeable stutter, presenter controls never leak to audience display, fully offline. See KICKOFF_BRIEF.md for the measured acceptance tests.
