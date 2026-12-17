# Journey integration and room test

Branch `integration/journey-rooms-38` includes the contents of PR #8 at `717dbfe` and PR #9 at `9a7e6a9`. The visual tree matches PR #9. Main is unchanged. Only Thomas merges to main after the room retest.

## Running the lesson

In Terminal run `cd ~/presentation-system-phase1` followed by `npm start` and open [the presenter](http://127.0.0.1:4173/) in Chrome. For fresh setup and control mappings see [README](README.md). Only the audience window renders Three.js. Move it to the extended display and press Enter. Keep the MacBook presenter visible. The top line should show Part 1 and 01 / 72. If the server is already running, open the existing presenter without starting a second process.

The last Part 1 stop (61, DNA → RNA → protein) shows a private break cue. Stay there as long as needed. Use Freeze for a break away from the camera and Resume on return. One next input starts Part 2 at 62. The break adds no extra stop. The last stop is 72. These numbers describe the current scene list.

- Point both index fingers down for next and up for previous. Hold for 500 ms. Relax both hands in view until **Idle**. An opposite input during a flight returns to its start. Repeated same-direction requests cannot queue further stops.
- The model holds still at a question and its reveal. Navigation stays enabled. Forward movement reveals the answer in the scene and releases the key on phones. Backing out of an unanswered question closes voting without revealing it. On revisiting a question, its earlier votes stay locked and the answer is hidden until the reveal stop.
- With no room, the local stage always shows lettered options at questions. Use hands up. A room needs internet on the Mac and student phones. They can use different networks. The presenter and models remain on loopback.
- With a configured Worker, select **Open room** at the opening or a question. Scan the QR to join anonymously or enter the six-digit code at the Worker home page. A tap commits one answer. The phone shows the saved choice. Live counts stay on the presenter. On advance the audience sees the correct option, explanation and final A–D tally once the Worker confirms that question is closed. Phones never receive the tally. During an outage or with no votes, the stage shows the local reveal without inventing a distribution.
- If the room drops, continue presenting. The answer options remain available. Ask for hands while reconnecting. The presenter retries the latest checkpoint and forward reveals. During a partition the phone may show an old question until it reconnects. Do not rely on the count until the room is live again.
- Choose **Close room** before ending. Wait for **Room closed**. If you see **Close pending**, leave the presenter open. It keeps retrying in the background. Closing the presenter also attempts to close the room. The application limits a room to 200 anonymous sessions. A four-hour alarm covers abrupt exits. A presenter reload starts a new session. Use the same browser on each phone for reconnects. Clearing storage or switching browsers creates another anonymous identity.

## Shared questions and music

`visual/content/questions.json` is the only question dataset. Screen and Worker read it through `visual/content/questions.mjs`. The order comes from `visual/src/story.js`. Each of the 11 question stops has a matching reveal. The visual draws all four options, figures and the reveal itself. The QR invitation has a reserved margin when a room is open so the card stays still on advance.

The Worker sends `studentView` to phones. At the reveal stop it adds `revealView`. Figures, aggregate counts and the shared file stay off the phone origin. The presenter closes voting on departure and syncs the next poll on arrival. Room updates never block the local controls.

The presenter loads an optional local track from the file picker or a local MP3 path in ignored `.env.music`. Web Audio trims quiet ends and blends up to one second across the loop in memory. The original stays untouched. Music starts off with 20% gain. On and off fade over 800 and 550 ms. By default questions, reveals and pipette stops reduce playback to a quarter of the selected gain over 350 ms. The gain returns over 900 ms. A stop can override this with boolean `musicDuck`. No track or path is sent to the Worker. With no local file, a music-on request leaves the lesson running and prompts for a local selection.

## Part 2 interface

The cap, presenter total and navigation bounds follow the length of `STOPS` in the checked-in `visual/src/story.js`. The same list drives the stage, the break cue and both Part 1 and Part 2 controls. The old external draft mount has been removed. No second checkout or preview command is needed at runtime.

Use numeric `part: 2` on pipette stops. The default is Part 1. A different `control` value opts out of the pipette. Questions and reveals always opt out. On entry, `pipetteMode` or a stop id beginning with `forward-`, `reverse-` or `repeat-` selects that mode. Otherwise the prior mode persists. The plunger returns to rest on navigation.

The stage passes the usual camera and freeze fields to `window.presentation.applyState(state)`. At pipette stops it adds this example payload under `state.pipette`.

```json
{ "mode": "forward", "plunger": 1, "volumeUL": 20.2, "indicator": "020", "tenths": ".2" }
```

The plunger values 0, 1 and 2 mean rest, first and second stop. PR #9 binds mode, plunger and volume to the live pipette. The visual derives the three whole digits and the red tenths window from the volume. The presenter also sends the separate display fields. The live instrument follows the controls, including the approved 30% reverse residue and repeater-style mode. Private rehearsal with the stage closed affects the presenter only.

## Optional answering setup

The local viewer can start without the platform checkout, Worker build or cloud credentials. For room engineering, point `ITP_REPO` in a local ignored `.env` at a checkout of interactive-teaching-platform with the feat/engineering commit `d72b58cc0e4e69f0128f3d8ab46de437d42077c5` and its npm workspace dependencies installed. The prepared worktree already points at that checkout.

1. `npm run room:build` reads the pinned Worker and contracts with git show, type-checks the eleven-question Lesson adapter and uses the same shared module at runtime. Only ignored `.room-build/` contains the platform source. No platform visual is included.
2. `npm run test:rooms` runs the actual Worker locally with Wrangler, a temporary secret, Chrome and synthetic clients. `npm run room:check` checks the deployment bundle without publishing.
3. **Deployment approved by Thomas and completed on 17 December 2026.** For maintenance, `npm run room:preview` uses the authenticated Cloudflare account to deploy a separate randomly named workers.dev Worker with a Durable Object, a secret and the three phone assets. Subsequent runs update that same preview. The command writes the endpoint and creation secret to ignored `.env.room`. Restart the presenter. Keep `.env*` and `.room-build/` private. Closing a room deletes its state and leaves the Worker deployed.
4. Use the public origin in the local `ROOM_URL` setting for manual code entry. Never share the configuration file. The preview URL is public. Anyone with the room code can join a live session. Use it for anonymous classroom feedback only.

The server sends only room traffic to the configured origin. The creation secret stays in Node. The host token stays off the stage and phones. A host-only sync command reconciles the checkpoint and forward reveals after an outage, including questions with no votes. Student joins, answer validation, persistent rounds, duplicate rejection, sockets and long polling use the platform backend. The phone stores a random, room-specific session identifier locally for reconnects and removes it when it learns the room has closed. No names, contact details or device fingerprints are requested. The Worker stores anonymous identifiers and choices for the session. A host-authorised close deletes the room record. The scheduled four-hour expiry covers abandoned sessions. No camera, microphone, notes, gesture logs or 3D assets are uploaded.

## Integrated checks on 17 December 2026

- `npm test` passed 36/36. Keyboard, sustained pointing and recognised Friday commands traversed both parts in both directions. The simulated teaching sequence (120 s, including single-hand points) caused zero navigation. Tests covered 901 valid P200 values and rejected out-of-range values and fractions between dial positions.
- `npm run test:parts` verified 142/142 adjacent moves through the actual r187 renderer. Each produced one arrival, even with repeated `applyState` calls and ten simulated seconds of dwell. A simulated one-hour break stayed at 61. The test measured pipette camera transforms, plunger positions and release, volume and tenths, all three mode responses and reverse residue. Synthetic hand landmarks exercise the input path separately from camera accuracy.
- `npm run test:browser` passed with the network restricted to loopback. Checks included audience privacy, stage reload, presenter and forwarded keys, mouse, gesture feedback, lockout and a missing music file. `npm run test:lesson` passed P200 controls and refusal, plus a rendered loop boundary, fade, ducking, gain restoration and pause/resume using the local 775.407 s track in muted Chrome. No audio is tracked by Git.
- `npm run test:speech` matched 120/120 synthetic Friday phrases, ten of each command. A separate two-minute synthetic Cantonese-English sample without the wake word produced 29 final results and zero executions. `npm run test:mic` passed the Chrome microphone simulation through AudioWorklet and Vosk, including one move across the break in each direction, all three mode changes on the real stage and music on/off. It timed out on the first mode command when run concurrently with the camera benchmark. Run the suites separately. A live room microphone and speaker test is still required.
- `npm run test:rooms` ran the local Worker with one mobile Chrome viewport and eleven HTTP clients. The browser joined in 66 ms. Eleven simultaneous submissions reached the presenter in 46–54 ms across rounds. Each of the eleven questions ended with 3/3/3/3 votes. The Worker counted 132 answers and rejected 121 duplicates. Rejoin, host-only actions, answer privacy, reveal-only audience counts, WebSocket and HTTP delivery, outage fallback and closing after reconnect passed. These local times exclude scanning and mobile data.

### Rendering and camera

Run one benchmark at a time. The reported rate uses Chrome animation-frame timestamps across the journey, including flights. It does not measure the projector or certify physical gesture accuracy. The physical test opens a visible Chrome session with the built-in camera only, blocks external requests and gives Vosk synthetic silence. No camera frames are saved or uploaded.

- `npm run test:journey` with a simulated camera and local Vosk completed all stops and replayed the gestures on the real model. The 1920 × 1080 viewport averaged 59.85 fps over 15,642 samples. The 95th percentile interval was 16.7 ms. Fourteen intervals exceeded 33 ms and the longest was 166.6 ms. Default adaptive rendering reduced the internal buffer to 1344 × 756.
- An initial fixed-size built-in camera run overlapped other suites. Chrome averaged 59.59 fps with a 17.7 ms p95 and a 682.9 ms worst interval. The buffer briefly changed to 1919 × 1079, failing the strict resolution check. Tracking also stalled briefly. Keep this result separate from the isolated measurements.
- `npm run test:journey -- --camera --fixed` in isolation completed all 72 stops with every one of 15,705 samples at 1920 × 1080. The stage averaged 59.90 fps, p95 17.7 ms, with nine intervals over 33 ms and a longest interval of 116.4 ms. The MacBook Air camera supplied 1280 × 720 at 30 fps. The median of the 70 numeric MediaPipe readings at stop arrivals was 17 fps. One other arrival showed a stale frame (58). Tracking sampled 3 fps at 69 and 4 fps at 72. The benchmark did not require hands in view.
- `npm run test:journey -- --fixed` with Chrome’s synthetic 1280 × 720 feed at 20 fps held the 1920 × 1080 stage for all 15,749 samples. The stage averaged 59.48 fps, p95 16.8 ms. There were 113 intervals over 33 ms and a worst interval of 66.7 ms. The median of 64 numeric tracking readings at arrivals was 10 fps. Seven arrivals showed a stale frame (33, 42, 43, 45, 48, 52, 55). Gesture replay passed.

Neither fixed-resolution run sustained 60 fps throughout. A stale camera result cancels a pending gesture, so check responsiveness during the room run. Default adaptive rendering remains enabled. The fixed flag only affects the benchmark.

## Earlier cloud verification on 17 December 2026

The following phone checks predate the two-part integration. The existing deployment and cloud flow are unchanged.

The Worker, SQLite Durable Object and three public phone assets deployed to Thomas’s existing account. No plan restriction blocked the deployment or these tests. The 200-session and four-hour limits are application settings. No account-wide capacity test was run.

- Thomas scanned the live test QR, answered and saw the poll on the stage. The Mac used his phone’s hotspot. Both shared a cellular connection. The presenter received one C vote while the audience tally stayed hidden. Advancing showed C and final counts of 0 / 0 / 1 / 0. Closing the room left its endpoint returning 404.
- Time from the test QR appearing on the Mac to the presenter reporting one join was 15.929 s including human delay. Phone navigation to the Joined state was 2.759 s. The camera’s scan timestamp is unavailable. Tap to presenter DOM update was approximately 293 ms using the fastest of multiple clock calibration samples. Minimum round trips were 59 ms on the phone and 245 ms on the Mac, so allow for clock uncertainty.
- Only the diagnostic QR with `?timing=1` before the room fragment enables phone timing. For a lone tester it adds three numeric measurements to the answer. The Worker clears them on the next host sync. Regular classroom QR codes omit this flag.
- A separate Chrome client on the deployed public service verified six-digit entry, 403 for student attempts at host actions, WebSocket and HTTP answer privacy, duplicate rejection with 409, answer recovery on reload, the exact phone reveal and deletion on close. The first physical test left the phone explanation unconfirmed.

- The 12:52 HKT physical retest recorded one C vote. The audience saw the tally only after advance, alongside the correct C option. Closing the room was verified by a 404 response. The QR appeared 8.264 s before the presenter showed a join, including camera positioning and opening the link. The phone reported 1.749 s from navigation to Joined. Estimated tap to presenter update was 349 ms with minimum clock calibration round trips of 72 ms on the phone and 248 ms on the Mac. The camera scan itself has no timestamp. Thomas confirmed the Mac used a separate internet connection, the phone used cellular data with Wi-Fi off, and the phone showed C and the explanation.

## Thomas’s physical retest

- [ ] Stop the server and close both windows. Turn off Wi-Fi before restarting from the prepared worktree. Open the stage on the extended display and verify that camera preview, live votes, controls and notes stay private. Try a question and a hands-up reveal with no network.
- [ ] Turn off Center Stage. Select the built-in camera. Use the 1, 2, 2.5 and 3 m positions and the beside-screen position in PHASE1.md. Check anatomical left/right with **Swap hand labels** off. With a left fist, rotate by right pinch-drag and pan by dragging an open right palm. Try two-pinched-hand zoom and the roof triangle reset. Hold both index fingers down or up for 0.5 s. Try ten advances and ten reversals. Check that sustained pointing moves once, a brief point does nothing and opening both hands restores **Idle**.
- [ ] Run through the last theory stop, pause for the break and cross into Part 2 and back. Check that 72 holds. Watch the tracking readout at 33, 42–55, 58, 69 and 72. If a hold drops, relax both hands, wait for Idle and record the stop and tracking rate. Test N/P, freeze/resume, repeated keys and a reversal during a flight.
- [ ] With the P200 live, hold the left palm open. Lower the pinched right hand by one and two palm widths and release. Confirm both stops, rest, rotation, zoom and all three modes. Compare keys 0/1/2 and 4/5/6 with the buttons. Check 20.0, 20.2, 21.0, 100.0 and 200.0 µL, both range refusals and the separate red tenths display.
- [ ] Start voice and wait for Listening. Try “Friday, music on”, the three mode commands, navigation, zoom, reset, freeze, resume and “Friday, music off”. Check ducking at questions and pipette stops, restoration, fades and looping on room speakers. Repeat each Friday command ten times at teaching distance and record misses and incorrect actions. Teach naturally in Cantonese and English for two minutes without Friday, including single-hand pointing. Require zero unintended actions. Save the log and record lighting, distance, stutters, tracking rate, stage fps and internal render size.
- [ ] Restore Mac internet. Use phones with Wi-Fi off. Open a room, scan from the back row and try code entry on another phone. Answer once, reload and check duplicates. Live counts belong on the presenter only. Advance once to show the correct option, explanation and confirmed distribution. Check all eleven question pairs. Disconnect the Mac during voting, continue via hands up, reconnect and check recovery. Close the room and wait for confirmation.
