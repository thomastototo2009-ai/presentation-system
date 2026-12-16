# STATUS — Gesture-Controlled 3D Presentation

Updated: 2026-12-16 (Phase 1 started on Mac; clutch/pan amendment approved; manual redesign routed to Claude)

## Where we are
- Phase 0 (decisions + feasibility) DONE. Work split approved 2026-12-16.
- Phase 1 viewer implemented on phase1/control-blocker after the approved clutch and pan amendment (7b85de7). Gate not passed. Awaiting real-room acceptance. See [launch guide](README.md#phase-1-on-macos), [evidence and room sheet](PHASE1.md) and [credits](CREDITS.md).
- VM-side research DONE 2026-12-16: voice + assets summary at research/VOICE_AND_ASSETS_SUMMARY.md (Vosk first for offline English voice; PDB 2DN1/2DN2 CC0 haemoglobin, BodyParts3D CC BY 4.0 anatomy, procedural vessels/RBC/DNA; transcription must be shown in a developing red cell in bone marrow, not a mature RBC).

## Locked decisions
See KICKOFF_BRIEF.md and SPEC_CONTROLS.md. Do not redesign them; if a locked decision blocks you, report and stop.

## Mac software checks
- 10/10 automated tests passed, including ten simulated single advances and zero motion in two simulated idle minutes.
- Local Vosk selected. Synthetic audio produced 70/70 correct command matches and zero executions in 120 seconds of mixed Cantonese and English. A synthetic microphone recording advanced one stage through the complete audio path.
- Headless Chrome passed the two-window test with simulated devices and external requests blocked. Physical room, hardware and Wi-Fi-off cold-start results remain unmeasured.

## Next actions
1. Thomas runs the room sheet with the built-in camera and extended display, recording lighting, distance, lag, wrong actions and misses. Save the presenter log.
2. Review any failures, tune thresholds if needed and repeat. Muse reviews the Phase 1 report and branch. Keep later phases gated until Thomas accepts the live mock lesson.

## Gates
Phase 1 gate: mock lesson on the Mac with natural talk + walking, zero accidental navigation, no noticeable stutter, presenter controls never leak to audience display, fully offline. See KICKOFF_BRIEF.md for the measured acceptance tests.
