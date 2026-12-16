# Gesture-Controlled 3D Presentation — Kickoff Brief

Prepared 2026-12-16; work split approved by Thomas 2026-12-16. Phase 1 (prove control is solid on Thomas's Mac) is the authorised starting point; later phases wait for their gates. Control details are locked in SPEC_CONTROLS.md — if this brief and SPEC_CONTROLS.md ever disagree, SPEC_CONTROLS.md wins.

## Locked decisions (Thomas, 2026-12-16)

- Independent system, NOT part of Jarvis and not dependent on it.
- Primary input: hand-gesture detection. English voice commands required in v1 (not deferred).
- Quality bar: product-grade, like a product-launch keynote （發布會級數） — cinematic polish, choreographed transitions, not a plain teaching demo. No deadline: "唔需要諗時間，奮力做好就ok".
- Teaching journey (guided stages, free rotate/zoom within each stage, point both index fingers down for next or up for previous with smooth fly-to (no swipe); NOT free continuous zoom):
  human body → blood vessels / blood flow → red blood cell → haemoglobin → amino-acid sequence → DNA (transcription; distinguish transcription vs translation).
- Haemoglobin is the main-thread protein; other proteins are side examples only.
- Audience: senior secondary gifted students （拔尖生） who have NOT yet learned DNA. Assume zero prior DNA knowledge, but teach real terms and mechanisms without dumbing down.
- On-screen labels: English only.
- Presentation setup: MacBook Air M4 connected by wired USB-C/HDMI to a larger screen. Extended display, never mirroring (mirroring would reverse labels and molecular handedness). Big screen = clean 3D for students; MacBook = presenter view (camera preview, tracking status, notes).
- Thomas stands in front of / beside the big screen and walks around while teaching; he returns to a fixed gesture zone in front of the MacBook to control. Therefore: no external camera purchase initially; MacBook built-in camera is the v1 route, Center Stage OFF during gesture use. Design must stay camera-agnostic so an external wired USB camera can be swapped in later.
- Controls (SPEC_CONTROLS.md, confirmed 2026-12-16, clutch amended same day with Thomas's approval): left-fist clutch governs rotate and pan only — hold left fist = rotate/pan enabled, release = off instantly; right pinch-drag = rotate; right open-palm drag = pan. Two-handed gestures are self-engaging and do NOT require the fist: two-hand pinch spread/close = zoom; hold both index fingers down for 0.5 s for next or up for 0.5 s for previous, then return to neutral before repeating (no swipe); triangle hold = reset. Walking and talking while nothing is engaged must never move the model.
- Voice: English commands only after code word "Friday" (next stage, previous stage, zoom in, zoom out, reset view, freeze, resume). Teaching speech is Cantonese mixed with English, so false-trigger tests must use that mix.

## Work split (approved by Thomas, 2026-12-16)

- Muse (VM): coordinator — architecture, English briefs, science/asset research, acceptance criteria, screenshot QA, unslop pass, stage reports.
- Claude Code (Thomas's VS Code on Mac): visual lead — 3D scenes, cinematic transitions, lighting, typography.
- Codex (Thomas's VS Code on Mac): engineering lead + integration — gesture detection, English voice, dual-display sync, offline packaging, performance.
- Codex (VM): support — isolated engineering, data prep, automated tests, code review.
- Cursor: Thomas's own editor only, not a third autonomous agent.
- One Git repo — https://github.com/thomastototo2009-ai/presentation-system (public; Thomas confirmed public is fine, 2026-12-16) — Thomas's Mac primary; VM is a temporary workspace. Repo carries a STATUS file (done / next) so any agent can take over cold.
- Note: VM Claude Code sign-in expired 15 Dec 2026, so VM-side checks are Codex-only until Thomas re-logs in. Claude Code's main work is on the Mac, so the plan is not blocked by this.

## Phases with acceptance gates (do not skip a gate)

1. Prove control is solid on the Mac: gesture zone, clutch, zoom/rotate/pan/reset, English voice commands, dual display, fully offline, keyboard/mouse backup.
2. Visual + scientific direction approved by Thomas at big-screen size. Haemoglobin/DNA from real structural data (e.g. a PDB human haemoglobin entry — verify the exact entry and licence before use; record source + licence in a credits file beside every external asset).
3. One showcase slice to near-final quality: blood vessel → red blood cell → haemoglobin → amino-acid sequence. If it is not stunning, fix it before expanding.
4. Complete the journey: human body to DNA.
5. Rehearsal + failure drills: cold start with Wi-Fi off, varied lighting/backlight, speech false-trigger test, tracking-loss recovery.

## Phase 1 acceptance tests (measure, don't eyeball)

- Gesture zone: mark 1 / 2 / 2.5 / 3 m and the beside-screen position; 10 zooms + 10 rotations each; record success rate and latency feel.
- Clutch: 2 minutes of normal teaching talk + walking with controls disengaged → zero model movement.
- Voice: read a realistic Cantonese-plus-English teaching script containing "next stage", "zoom in", "DNA" but never "Friday" → zero false triggers; then each "Friday, …" command 10× at gesture-zone distance → record recognition rate per command.
- Offline: Wi-Fi off, cold start → gesture + voice + dual display all work. (Browser built-in speech recognition may need internet — evaluating a local voice option is part of Phase 1, not an afterthought.)
- Backlight: bright big screen behind Thomas → hands still tracked, or a documented standing-position/lighting fix.

## Still open (ask Thomas; do not guess)

- Visual style direction within "keynote grade": clean stylised teaching models vs realistic anatomy.
- Big-screen resolution / aspect ratio of the actual venue screen, if known.
- Which side-example proteins beyond haemoglobin.

## Ready-to-paste prompt A — Codex in VS Code (engineering spike, Phase 1 only)

> You are the engineering lead for a gesture-controlled 3D presentation system on this MacBook Air M4. Read KICKOFF_BRIEF.md and SPEC_CONTROLS.md in this repo first; their locked decisions are not up for redesign. Control spec summary: left-fist clutch governs rotate and pan only (hold = enabled, release = off); right pinch-drag = rotate; right open-palm drag = pan; two-hand gestures are self-engaging and do NOT require the fist: two-hand pinch spread/close = zoom; hold both index fingers down for 0.5 s for next or up for 0.5 s for previous, then return to neutral before repeating (no swipe); triangle hold = reset; English voice commands only after code word 'Friday' (next stage, previous stage, zoom in, zoom out, reset view, freeze, resume); teaching speech is Cantonese mixed with English, so false-trigger tests must use that mix. Phase 1 only: prove control is solid. Build a local, fully offline web viewer (MediaPipe Hand Landmarker + Three.js or justify a better local stack) with: built-in camera hand tracking (camera-agnostic device picker), an engage/disengage clutch gesture, zoom/rotate/pan/reset, next and previous stages by gesture with voice and keyboard backups, a small fixed set of English voice commands using a LOCAL speech recogniser (evaluate options and report which you chose and why; browser cloud speech does not meet the offline requirement), dual-display output (clean stage view + presenter view with camera preview and tracking status), and keyboard/mouse backup for every action. Use one placeholder 3D object; visual polish is Claude Code's job, not yours. Guardrails: if a required decision or asset is missing, report the blocker and stop — do not substitute or guess. Record source and licence for every external asset in CREDITS.md. Work on a branch; do not merge — stop at a pull request (or a local branch summary if no remote exists yet) and report: what works, the Phase 1 acceptance-test results you could run, and what still needs Thomas's real-room test. Update STATUS.md before finishing.

## Ready-to-paste prompt B — Claude Code in VS Code (visual direction, Phase 2; run after Phase 1 gate passes)

> You are the visual lead for a gesture-controlled 3D presentation system. Read KICKOFF_BRIEF.md and SPEC_CONTROLS.md first; their locked decisions are not up for redesign. The quality bar is a product-launch keynote: cinematic fly-to transitions between guided stages (human → vessels/blood flow → red blood cell → haemoglobin → amino-acid sequence → DNA), premium lighting, few large precise English labels, no walls of text, no crude placeholders. Haemoglobin and DNA must come from real structural data — verify the exact source and licence, and record both in CREDITS.md beside the asset; if licensing is unclear, stop and report instead of downloading. First deliverable is direction, not the full journey: one stage (red blood cell → haemoglobin) rendered at big-screen size for Thomas's approval, plus the transition into and out of it. Do not change the gesture/voice engineering from Phase 1. Work on a branch; do not merge — stop at a pull request and report what is proven on screen vs what still needs Thomas's judgement. Update STATUS.md before finishing.
