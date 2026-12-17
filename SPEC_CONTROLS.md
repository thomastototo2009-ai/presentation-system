# Control specification (confirmed by Thomas, 2026-12-17)

## Gestures
- **Engage / disengage (amended 2026-12-16, Thomas approved):** the left-fist clutch governs ROTATE and PAN only. Hold left fist closed = rotate/pan enabled; release = off instantly. Zoom, next stage, previous stage and reset each use their own two-handed hold without the fist. Release either pinch to stop zoom. While nothing is engaged, walking and talking must never move the model.
- **Rotate:** left fist held + right-hand pinch and drag.
- **Pan:** left fist held + right open-palm drag.
- **Zoom:** two-hand pinch, spread = zoom in, close = zoom out.
- **Next stage** (Thomas's revised decision, 16 December 2026). Point both index fingers **down** continuously for 500 ms to advance once. Backups are “Friday, next stage”, N and Page Down.
- **Previous stage.** Point both index fingers **up** continuously for 500 ms to go back once. Backups are “Friday, previous stage”, P and Page Up.
- **Navigation lockout.** Keep the other fingers curled for a clear point. One hand, opposite directions, open palms or a point shorter than 500 ms must not navigate. Neither direction requires the fist or a release to trigger. After a change, relax both hands in view until neutral before another gesture can fire. Holding the point, reversing directly or losing tracking cannot bypass the lock. The presenter shows both pointing directions, hold progress and the lock state.
- **Reset view:** hold both hands in a triangle gesture.
- Swipe gestures are explicitly rejected: too easy to trigger accidentally, direction unclear.

## Voice (English commands, local/offline recogniser)
- Code word: **"Friday"**. Commands execute only after the code word, e.g. "Friday, next stage".
- Command set: next stage, previous stage, zoom in, zoom out, reset view, freeze, resume, music on, music off. With P200 controls active, also allow forward mode, reverse mode and repeat mode.
- Teaching language is Cantonese mixed with English terms, so false-trigger testing must include realistic Cantonese+English teaching speech containing words like "next", "stage", "zoom" and "DNA" without the code word — zero executions allowed.
- Phase 1 spike order from research: Vosk first, Apple Speech second, Chrome explicit on-device third. Browser cloud speech does not meet the offline requirement.

## P200 and music controls (17 December 2026)

- Thomas approved the Part 2 plunger gesture. Keep the left palm open and lower a pinched right hand from its starting point. Measure one and two right-palm widths for first and second stop. Release the pinch or open-hand pose to return to rest. Loss of tracking releases a gesture press. Rotate and zoom retain their existing shapes.
- The instrument is enabled only at Part 2 pipette stops and in private rehearsal. Buttons and keys 0, 1, 2 set rest, first and second. Buttons and keys 4, 5, 6 select forward, reverse and repeat. Mode changes, freeze and navigation return the plunger to rest.
- The P200 covers 20.0 through 200.0 µL in 0.2 µL increments. Keep the hundreds, tens and ones in a three-digit indicator. Show tenths separately and the complete decimal value alongside. At 20.2 µL show 020 + .2 and at 21.0 µL show 021 + .0. Refuse invalid entries visibly and preserve the prior setting.
- Demonstrate 20.0, 100.0 and 200.0 µL with buttons or keys 7, 8 and 9. The bracket keys step down and up. Typed values use Set or Enter. Show 1 mL = 1,000 µL and 200 µL = 0.2 mL.
- Music has separate presenter controls. Use M to toggle, I and O for on and off, and comma and period to change volume by five percentage points. Music remains controllable while the lesson is frozen.

## Acceptance tests (Phase 1, in addition to KICKOFF_BRIEF.md)
1. Brief points in either direction, including a 499 ms hold, cause no navigation. Sustained holds and changes of direction without neutral cause no repeats.
2. Ten simulated down holds produce exactly ten single advances. Ten up holds produce exactly ten single moves back. Repeat physically and record distance, lighting, misses and double jumps.
3. Two minutes of Cantonese+English teaching talk including "next stage", "zoom in", "DNA" but never "Friday" → zero voice executions.
4. Each "Friday, …" command spoken 10 times at gesture-zone distance → recognition rate recorded per command.
5. Wi-Fi off cold start → gestures, voice and dual display all work.
6. Two minutes of natural teaching movements including single-hand pointing must produce zero stage changes. Report simulated and real-room results separately.
