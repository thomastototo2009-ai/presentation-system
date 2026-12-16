# STATUS — Gesture-Controlled 3D Presentation

Updated: 2026-12-16 (Phase 1 started on Mac; clutch/pan amendment approved; manual redesign routed to Claude)

## Where we are
- Phase 0 (decisions + feasibility) DONE. Work split approved 2026-12-16.
- Phase 1 STARTED on Thomas's Mac 2026-12-16: Codex read the locked docs, stopped on two spec gaps (left-fist clutch vs two-handed gestures; pan had no gesture), branch phase1/control-blocker, draft PR #1 open unmerged, no viewer code yet. Thomas approved the amendment same day (below); reply for Codex given to Thomas to paste — Codex resumption unconfirmed.
- VM-side research DONE 2026-12-16: voice + assets summary at research/VOICE_AND_ASSETS_SUMMARY.md (Vosk first for offline English voice; PDB 2DN1/2DN2 CC0 haemoglobin, BodyParts3D CC BY 4.0 anatomy, procedural vessels/RBC/DNA; transcription must be shown in a developing red cell in bone marrow, not a mature RBC).

## Locked decisions
See KICKOFF_BRIEF.md and SPEC_CONTROLS.md. Do not redesign them; if a locked decision blocks you, report and stop.

## Next actions
1. Repo created by Thomas 2026-12-16: https://github.com/thomastototo2009-ai/presentation-system (default branch main). Repo is PUBLIC; Thomas confirmed 2026-12-16 public is fine and docs should be pushed. Next: clone on Mac.
2. Control spec CONFIRMED 2026-12-16 and AMENDED same day (SPEC_CONTROLS.md, Thomas approved): left-fist clutch governs rotate and pan only (right pinch-drag = rotate, right open-palm drag = pan); two-handed gestures self-engaging, no fist needed (two-hand pinch zoom, palms-together hold 0.5s then open = next stage only — no previous-stage gesture, swipe rejected — triangle hold = reset); voice code word 'Friday'; teaching language Cantonese + English. Venue screen resolution still unknown.
3. Codex in VS Code on Mac: Phase 1 engineering spike (prompts/PROMPT_CODEX_PHASE1.md) — awaiting Thomas pasting the amendment reply so Codex resumes on its branch. Claude in VS Code: Phase 2 visual direction prompt given to Thomas 2026-12-16 (early, before Phase 1 gate, at his request), plus user-manual design prompt (prompts/PROMPT_CLAUDE_MANUAL.md) after Thomas rejected Muse's own manual drawings; Muse QA's both drafts. Thursday 17 Dec teaching runs without the gesture system: teaching pack + separate interactive PowerPoint side chat.
4. Muse VM: QA the Phase 1 report/branch when Codex returns it; report stage log to Thomas. (Voice + asset research is done — see research/VOICE_AND_ASSETS_SUMMARY.md.)

## Gates
Phase 1 gate: mock lesson on the Mac with natural talk + walking, zero accidental navigation, no noticeable stutter, presenter controls never leak to audience display, fully offline. See KICKOFF_BRIEF.md for the measured acceptance tests.
