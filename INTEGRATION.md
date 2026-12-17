# Journey integration and room test

Branch `integration/journey-rooms-38` builds on PR #8 at `905ced5`. Keep both unmerged until Thomas retests. The controls use the public API of the unchanged visual in this checkout. Later revisions to the visual need a repeat of these checks.

## Running the lesson

In the prepared worktree run `npm start` and open [the presenter](http://127.0.0.1:4173/) in Chrome. For fresh setup and control mappings see [README](README.md). Only the audience window renders Three.js. Move it to the extended display and press Enter. Keep the MacBook presenter visible.

- Point both index fingers down for next and up for previous. Hold for 500 ms. Relax both hands in view until **Idle**. An opposite input during a flight returns to its start. Repeated same-direction requests cannot queue further stops.
- The model holds still at a question and its reveal. Navigation stays enabled. Forward movement reveals the answer in the scene and releases the key on phones. Backing out of an unanswered question closes voting without revealing it. On revisiting a question, its earlier votes stay locked and the answer is hidden until the reveal stop.
- With no room, the local stage always shows lettered options at questions. Use hands up. A room needs internet on the Mac and student phones. They can use different networks. The presenter and models remain on loopback.
- With a configured Worker, select **Open room** at the opening or a question. Scan the QR to join anonymously or enter the six-digit code at the Worker home page. A tap commits one answer. The phone shows the saved choice. Only the presenter receives the distribution.
- If the room drops, continue presenting. The answer options remain available. Ask for hands while reconnecting. The presenter retries the latest checkpoint and forward reveals. During a partition the phone may show an old question until it reconnects. Do not rely on the count until the room is live again.
- Choose **Close room** before ending. Closing the presenter also attempts to close the room. The preview limits a room to 200 anonymous sessions. A four-hour alarm covers abrupt exits. A presenter reload starts a new session. Use the same browser on each phone for reconnects. Clearing storage or switching browsers creates another anonymous identity.

## Shared questions and music

`visual/content/questions.json` is the only question dataset. Screen and Worker read it through `visual/content/questions.mjs`. The order comes from `visual/src/story.js`. Each of the 11 question stops has a matching reveal. The visual draws all four options, figures and the reveal itself. The QR invitation has a reserved margin when a room is open so the card stays still on advance.

The Worker sends `studentView` to phones. At the reveal stop it adds `revealView`. Figures, aggregate counts and the shared file stay off the phone origin. The presenter closes voting on departure and syncs the next poll on arrival. Room updates never block the local controls.

The presenter loads an optional local track from the file picker or a local MP3 path in ignored `.env.music`. Web Audio trims quiet ends and blends up to one second across the loop in memory. The original stays untouched. Music starts off with 20% gain. On and off fade over 800 and 550 ms. By default questions, reveals and pipette stops reduce playback to a quarter of the selected gain over 350 ms. The gain returns over 900 ms. A stop can override this with boolean `musicDuck`. No track or path is sent to the Worker.

## Part 2 interface

The cap and presenter total come directly from `STOPS.length`. The default build has 38 stops. For a local preview, point `LESSON_VISUAL_SRC` in ignored `.env.parts` to the trusted draft’s absolute `visual/src` directory. Run `npm run start:parts` instead of `npm start`. This serves draft source and CSS read-only. The shared questions, models, assets and Three.js still come from the integration checkout. Restart and reload both windows after a draft revision.

Use numeric `part: 2` on pipette stops. The default is Part 1. A different `control` value opts out of the pipette. Questions and reveals always opt out. On entry, `pipetteMode` or a stop id beginning with `forward-`, `reverse-` or `repeat-` selects that mode. Otherwise the prior mode persists. The plunger returns to rest on navigation.

The stage passes the usual camera and freeze fields to `window.presentation.applyState(state)`. At pipette stops it adds this example payload under `state.pipette`.

```json
{ "mode": "forward", "plunger": 1, "volumeUL": 20.2, "indicator": "020", "tenths": ".2" }
```

The plunger values 0, 1 and 2 mean rest, first and second stop. The draft accepts camera movement. Claude still needs to bind the live fields to the animated instrument and its readout. The scripted animation currently controls those values. Private rehearsal with the stage closed affects the presenter only.

## Optional answering setup

The local viewer can start without the platform checkout, Worker build or cloud credentials. For room engineering, point `ITP_REPO` in a local ignored `.env` at a checkout of interactive-teaching-platform with the feat/engineering commit `d72b58cc0e4e69f0128f3d8ab46de437d42077c5` and its npm workspace dependencies installed. The prepared worktree already points at that checkout.

1. `npm run room:build` reads the pinned Worker and contracts with git show, type-checks the eleven-question Lesson adapter and uses the same shared module at runtime. Only ignored `.room-build/` contains the platform source. No platform visual is included.
2. `npm run test:rooms` runs the actual Worker locally with Wrangler, a temporary secret, Chrome and synthetic clients. `npm run room:check` checks the deployment bundle without publishing.
3. **Public deployment requires approval.** After approval, `npm run room:preview` uses the authenticated Cloudflare account to deploy a separate randomly named workers.dev Worker with a Durable Object, a secret and the three phone assets. Subsequent runs update that same preview. The command writes the endpoint and creation secret to ignored `.env.room`. Restart the presenter. Keep `.env*` and `.room-build/` private. Closing a room deletes its state and leaves the Worker deployed.
4. Check the public site from mobile data, confirm a real scan, and close the trial room. The preview URL is public. Anyone with the room code can join a live session. Use it for anonymous classroom feedback only.

The server sends only room traffic to the configured origin. The creation secret stays in Node. The host token stays off the stage and phones. A host-only sync command reconciles the checkpoint and forward reveals after an outage, including questions with no votes. Student joins, answer validation, persistent rounds, duplicate rejection, sockets and long polling use the platform backend. The phone stores its session identifier locally for reconnects. No camera, microphone, notes, gesture logs or 3D assets are uploaded.

## Automated results on 17 December 2026

- `npm test` passed 35/35, including all shared question checks, simulated navigation, two minutes of teaching movement with zero unexpected moves, all 901 valid P200 settings, refusals and gesture release.
- `npm run test:browser` passed with simulated devices and external requests blocked. `npm run test:speech` matched 120/120 synthetic Friday commands with local Vosk. Two minutes of mixed Cantonese and English without Friday caused zero executions. `npm run test:mic` sent synthetic speech through the browser microphone path. One next command moved exactly one stage. All three mode commands and both music commands worked in rehearsal with no stage change.
- `npm run test:lesson` exercised the presenter panel, simulated plunger travel, buttons, keys, unit conversion and refusals. With Thomas’s local 775.407 s MP3 it rendered a loop boundary and checked gain, ducking, restoration and suspend/resume in muted Chrome. Listening on the venue speakers remains outstanding.
- `npm run test:parts` passed with a 41-stop fixture. `node --env-file=.env.parts tests/parts.js` used the evolving draft read-only. It found 72 stops, entered Part 2 at 62, checked the real pipette camera matrix for rotation and zoom, verified instrument fields at the display API and reached stop 72. It does not certify live instrument animation.
- `npm run test:journey` replayed synthetic landmarks through the 38-stop r187 scene with Vosk listening and a simulated camera feed without hands. Headless Chrome averaged 60.0 browser frames/s at 1920 × 1080 with 16.7 ms p95 frame time. Sampled tracking was 19–20 fps. Earlier runs showed adaptive resolution and slow frames near stop 35. Physical display and camera performance remain unverified.
- `npm run test:rooms` used the real local Worker, one mobile Chrome viewport and eleven HTTP clients. All 11 questions recorded 3/3/3/3. All 132 votes counted once and 121 duplicates were rejected. Rejoins restored saved answers. Checks covered WebSocket and HTTP, answer privacy, delayed reveals, hands up during outages and closure. The same test passed on the 72-stop preview with `node --env-file=.env --env-file=.env.parts tests/rooms.js` after building the Worker. In the paired run, page navigation to joined took 839 ms on the 38-stop build and 58 ms on the preview. Eleven concurrent submissions to the presenter total took 43–56 ms and 43–50 ms respectively. These local timings exclude scanning and mobile network time.
- Earlier local checks decoded four QR screenshots with macOS Vision and passed a Worker dry run. No cloud deployment or mobile-data trial has taken place.

## Thomas’s physical retest

- [ ] Turn Wi-Fi off before launch. Cold-start both windows, camera and voice. Confirm labels and options on the audience display and zero presenter controls, counts or notes there.
- [ ] Use the real extended display at venue resolution. Exercise all gestures, mid-flight reversal, the neutral lock, manual freeze/resume, all twelve Friday commands with and without local background music, and backups. Check the hold and reveal at all eleven checkpoints. Record misses, lag, stutter and extra moves. Compare the private header’s stage fps and internal resolution with tracking fps under the camera. Both are included in Save log.
- [ ] In rehearsal and then on the connected model, try each plunger depth, pinch release and tracking loss. Compare all modes and the split indicator with the presenter. Try 20.0, 20.2, 21.0, 100.0 and 200.0 µL and both range refusals. Listen for clicks and check lowered gain during questions.
- [ ] Teach naturally for two minutes with Cantonese and English, walking and pointing with one hand. Require zero accidental navigation. Save the presenter log and note room distance and lighting.
- [ ] With the approved preview online, scan from the back row on mobile data. Time scan to joined and tap to visible count. Reload a phone, try a duplicate, then interrupt Mac internet during a question. Continue by hands up, reconnect and verify the current question or reveal. Close the room.
