# STATUS — Gesture-Controlled 3D Presentation

Updated: 2026-12-16 (Phase 2 visual direction slice ready for Thomas's approval; PR open, unmerged)

## Where we are
- Phase 0 (decisions + feasibility) DONE. Work split approved 2026-12-16.
- Phase 1 STARTED on Thomas's Mac 2026-12-16: Codex read the locked docs, stopped on two spec gaps (left-fist clutch vs two-handed gestures; pan had no gesture), branch phase1/control-blocker, draft PR #1 open unmerged, no viewer code yet. Thomas approved the amendment same day (below); reply for Codex given to Thomas to paste — Codex resumption unconfirmed.
- Phase 2 visual direction READY FOR THOMAS'S APPROVAL, 2026-12-16. Claude did this early, before the Phase 1 gate, at Thomas's request.
  - Branch `phase2/visual-direction`; PR #2 open and NOT merged.
  - Contents: a slice under `visual/` covering red blood cell → haemoglobin, with transitions in and out. The five stops are blood flow → red blood cell → haemoglobin → oxygen binding → β-chain sequence.
  - Haemoglobin data is PDB 2DN1, licence CC0, recorded in `visual/assets/hemoglobin/CREDITS.md`.
  - Runs at 60 fps on the M4 at 1080p and on a 4K screen, using adaptive render resolution. Fully offline.
  - Review page with stills, 4K stills, video and 12 judgement items: `docs/direction/DIRECTION.md`.
  - Phase 1 gesture and voice code untouched.
  - Integration notes for Codex:
    - `window.presentation.applyState({stage, yaw, pitch, scale, x, y, frozen})` is a drop-in for the Phase 1 `render(state)`.
    - The slice vendors three.js r187; Phase 1 pins 0.180.0. Use the slice's copy when merging.
  - Housekeeping: Claude accidentally modified the untracked root `package.json`, `package-lock.json` and `.gitignore` left by the Phase 1 agent. They have been restored and now match phase1/control-blocker (09a9850) byte for byte. They are left uncommitted on this branch.
  - Not built yet: human → vessels, and DNA. The DNA source and licence will be verified before anything is downloaded.
- VM-side research DONE 2026-12-16: voice + assets summary at research/VOICE_AND_ASSETS_SUMMARY.md (Vosk first for offline English voice; PDB 2DN1/2DN2 CC0 haemoglobin, BodyParts3D CC BY 4.0 anatomy, procedural vessels/RBC/DNA; transcription must be shown in a developing red cell in bone marrow, not a mature RBC).

## Locked decisions
See KICKOFF_BRIEF.md and SPEC_CONTROLS.md. Do not redesign them; if a locked decision blocks you, report and stop.

## Next actions
1. Repo created by Thomas 2026-12-16: https://github.com/thomastototo2009-ai/presentation-system (default branch main). Repo is PUBLIC; Thomas confirmed 2026-12-16 public is fine and docs should be pushed. Next: clone on Mac.
2. Control spec CONFIRMED 2026-12-16 and AMENDED same day (SPEC_CONTROLS.md, Thomas approved): left-fist clutch governs rotate and pan only (right pinch-drag = rotate, right open-palm drag = pan); two-handed gestures self-engaging, no fist needed (two-hand pinch zoom, palms-together hold 0.5s then open = next stage only — no previous-stage gesture, swipe rejected — triangle hold = reset); voice code word 'Friday'; teaching language Cantonese + English. Venue screen resolution still unknown.
3. Codex in VS Code on Mac: Phase 1 engineering spike (prompts/PROMPT_CODEX_PHASE1.md) — awaiting Thomas pasting the amendment reply so Codex resumes on its branch. Claude in VS Code: Phase 2 visual direction slice delivered 2026-12-16 (see Where we are). Thomas to review `docs/direction/DIRECTION.md` and approve, or send changes, before the full journey is built. Also user-manual design prompt (prompts/PROMPT_CLAUDE_MANUAL.md) after Thomas rejected Muse's own manual drawings; Muse QA's both drafts. Thursday 17 Dec teaching runs without the gesture system: teaching pack + separate interactive PowerPoint side chat.
4. Muse VM: QA the Phase 1 report/branch when Codex returns it; report stage log to Thomas. (Voice + asset research is done — see research/VOICE_AND_ASSETS_SUMMARY.md.)

## Gates
Phase 1 gate: mock lesson on the Mac with natural talk + walking, zero accidental navigation, no noticeable stutter, presenter controls never leak to audience display, fully offline. See KICKOFF_BRIEF.md for the measured acceptance tests.
