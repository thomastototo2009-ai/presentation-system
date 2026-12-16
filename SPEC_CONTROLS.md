# Control specification (confirmed by Thomas, 2026-12-16)

## Gestures
- **Engage / disengage (amended 2026-12-16, Thomas approved):** the left-fist clutch governs ROTATE and PAN only. Hold left fist closed = rotate/pan enabled; release = off instantly. Two-handed gestures (zoom, next stage, reset) are self-engaging: they are deliberate shapes with their own hold/dwell and release-to-stop, and do NOT require the fist. While nothing is engaged, walking and talking must never move the model.
- **Rotate:** left fist held + right-hand pinch and drag.
- **Pan:** left fist held + right open-palm drag.
- **Zoom:** two-hand pinch, spread = zoom in, close = zoom out.
- **Next stage:** palms together, hold ~0.5 s (arming), then open palms. The hold is required so the initial palms-together movement is never misread; a brief palms touch without the hold does nothing. After a stage change, lock out until hands return to a natural/neutral position so stages cannot double-jump.
- **Previous stage:** NO gesture (Thomas's decision, 2026-12-16 — reverse gestures risk misreading). Previous stage is by voice ("Friday, previous stage") and keyboard backup.
- **Reset view:** hold both hands in a triangle gesture.
- Swipe gestures are explicitly rejected: too easy to trigger accidentally, direction unclear.

## Voice (English commands, local/offline recogniser)
- Code word: **"Friday"**. Commands execute only after the code word, e.g. "Friday, next stage".
- Command set: next stage, previous stage, zoom in, zoom out, reset view, freeze, resume.
- Teaching language is Cantonese mixed with English terms, so false-trigger testing must include realistic Cantonese+English teaching speech containing words like "next", "stage", "zoom" and "DNA" without the code word — zero executions allowed.
- Phase 1 spike order from research: Vosk first, Apple Speech second, Chrome explicit on-device third. Browser cloud speech does not meet the offline requirement.

## Acceptance tests (Phase 1, in addition to KICKOFF_BRIEF.md)
1. Palms together without the 0.5 s hold → no stage change. Palms open without prior armed hold → no stage change.
2. Armed next-stage gesture repeated 10 times → exactly 10 single stage advances, no double-jumps, no misses recorded with distance/lighting noted.
3. Two minutes of Cantonese+English teaching talk including "next stage", "zoom in", "DNA" but never "Friday" → zero voice executions.
4. Each "Friday, …" command spoken 10 times at gesture-zone distance → recognition rate recorded per command.
5. Wi-Fi off cold start → gestures, voice and dual display all work.
