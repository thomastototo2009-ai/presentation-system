# STATUS — Gesture-Controlled 3D Presentation

Updated: 2026-12-16 (Phase 1 started on Mac; clutch/pan amendment approved; manual redesign routed to Claude)

## Where we are
- Phase 0 (decisions + feasibility) DONE. Work split approved 2026-12-16.
- Phase 1 BLOCKED at control review on the Mac. No viewer code or external assets added. Local speech recognisers have not been benchmarked. No acceptance tests run.
- VM-side research DONE 2026-12-16: voice + assets summary at research/VOICE_AND_ASSETS_SUMMARY.md (Vosk first for offline English voice; PDB 2DN1/2DN2 CC0 haemoglobin, BodyParts3D CC BY 4.0 anatomy, procedural vessels/RBC/DNA; transcription must be shown in a developing red cell in bone marrow, not a mature RBC).

## Locked decisions
See KICKOFF_BRIEF.md and SPEC_CONTROLS.md. Do not redesign them; if a locked decision blocks you, report and stop.

## Decisions needed from Thomas
1. Releasing the left fist disengages control immediately. Two-hand pinch zoom, palms together then open for next stage, and triangle reset each require the left hand to leave the fist. Which actions does the clutch gate, and when may those three gestures execute?
2. Phase 1 requires pan. Should pan be keyboard/mouse only, or which gesture should activate it?

## Next actions
1. Record Thomas's clarification in SPEC_CONTROLS.md before implementing the Phase 1 spike in prompts/PROMPT_CODEX_PHASE1.md.
2. Run the acceptance tests in both locked documents. Thomas's room checks include gesture distances and backlight, single advances and rejected gestures, disengaged walking, Cantonese/English false triggers, all seven Friday commands and a Wi-Fi-off cold start with extended displays.
3. Muse VM reviews the Phase 1 report and implementation branch. Venue screen resolution remains unknown.

## Gates
Phase 1 gate: mock lesson on the Mac with natural talk + walking, zero accidental navigation, no noticeable stutter, presenter controls never leak to audience display, fully offline. See KICKOFF_BRIEF.md for the measured acceptance tests.
