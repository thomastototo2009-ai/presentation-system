# STATUS — Gesture-Controlled 3D Presentation

Updated: 2026-12-16 (kickoff approved by Thomas)

## Where we are
- Phase 0 (decisions + feasibility) DONE. Work split approved 2026-12-16.
- Phase 1 (prove control is solid on Thomas's Mac) NOT STARTED on the Mac yet.
- VM-side research DONE 2026-12-16: voice + assets summary at research/VOICE_AND_ASSETS_SUMMARY.md (Vosk first for offline English voice; PDB 2DN1/2DN2 CC0 haemoglobin, BodyParts3D CC BY 4.0 anatomy, procedural vessels/RBC/DNA; transcription must be shown in a developing red cell in bone marrow, not a mature RBC).

## Locked decisions
See KICKOFF_BRIEF.md and SPEC_CONTROLS.md. Do not redesign them; if a locked decision blocks you, report and stop.

## Next actions
1. Repo created by Thomas 2026-12-16: https://github.com/thomastototo2009-ai/presentation-system (default branch main). Repo is PUBLIC; Thomas confirmed 2026-12-16 public is fine and docs should be pushed. Next: clone on Mac.
2. Control spec CONFIRMED 2026-12-16 (SPEC_CONTROLS.md): left-fist clutch, right pinch-drag rotate, two-hand pinch zoom, palms-together hold 0.5s then open = next stage only (no previous-stage gesture; swipe rejected), triangle hold = reset, voice code word 'Friday', teaching language Cantonese + English. Venue screen resolution still unknown.
3. Codex in VS Code on Mac: Phase 1 engineering spike using prompts/PROMPT_CODEX_PHASE1.md. Thomas clones repo on Mac and pastes the prompt.
4. Muse VM: QA the Phase 1 report/branch when Codex returns it; report stage log to Thomas. (Voice + asset research is done — see research/VOICE_AND_ASSETS_SUMMARY.md.)

## Gates
Phase 1 gate: mock lesson on the Mac with natural talk + walking, zero accidental navigation, no noticeable stutter, presenter controls never leak to audience display, fully offline. See KICKOFF_BRIEF.md for the measured acceptance tests.
