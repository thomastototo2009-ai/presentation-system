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

In **Background music**, select a local file and use the presenter player. It starts paused at 20% volume and loops once playing. The browser uses a temporary blob URL. Reloading clears the selection. No track is distributed, uploaded, or committed.

## Optional answering setup

The local viewer can start without the platform checkout, Worker build or cloud credentials. For room engineering, point `ITP_REPO` in a local ignored `.env` at a checkout of interactive-teaching-platform with the feat/engineering commit `d72b58cc0e4e69f0128f3d8ab46de437d42077c5` and its npm workspace dependencies installed. The prepared worktree already points at that checkout.

1. `npm run room:build` reads the pinned Worker and contracts with git show, type-checks the eleven-question Lesson adapter and uses the same shared module at runtime. Only ignored `.room-build/` contains the platform source. No platform visual is included.
2. `npm run test:rooms` runs the actual Worker locally with Wrangler, a temporary secret, Chrome and synthetic clients. `npm run room:check` checks the deployment bundle without publishing.
3. **Public deployment requires approval.** After approval, `npm run room:preview` uses the authenticated Cloudflare account to deploy a separate randomly named workers.dev Worker with a Durable Object, a secret and the three phone assets. Subsequent runs update that same preview. The command writes the endpoint and creation secret to ignored `.env.room`. Restart the presenter. Keep `.env*` and `.room-build/` private. Closing a room deletes its state and leaves the Worker deployed.
4. Check the public site from mobile data, confirm a real scan, and close the trial room. The preview URL is public. Anyone with the room code can join a live session. Use it for anonymous classroom feedback only.

The server sends only room traffic to the configured origin. The creation secret stays in Node. The host token stays off the stage and phones. A host-only sync command reconciles the checkpoint and forward reveals after an outage, including questions with no votes. Student joins, answer validation, persistent rounds, duplicate rejection, sockets and long polling use the platform backend. The phone stores its session identifier locally for reconnects. No camera, microphone, notes, gesture logs or 3D assets are uploaded.

## Automated results on 17 December 2026

- `npm test` passed 29/29, including the visual question suite, all 38 stops, both navigation directions and 120 seconds of simulated teaching with zero unintended moves.
- `npm run test:browser` passed with external requests blocked. Local music selection and playback used an in-memory silent WAV. Actual music and speech together still need room testing.
- `npm run test:journey` exercised the 38-stop r187 scene in headless Chrome at a 1920 × 1080 viewport with a synthetic camera feed without hands and Vosk listening. Synthetic landmarks then drove rotation, pan, zoom, reset and navigation. A run before the Q-B5 update averaged 59.9 browser frames/s with adaptive resolution down to 1486 × 836. The tracking readout dipped to 1 fps at stop 35. The final isolated run at `905ced5` averaged 59.97 browser frames/s with 16.8 ms p95 frame time. Internal resolution fell to 1344 × 756. Tracking samples ranged from 9 to 19 fps, with 188 ms latency sampled at stop 35. The initial test hung after its checks. Both repeats exited cleanly after the test server cleanup change. These are browser timings. Confirm real camera tracking and physical display performance in the room.
- `npm run test:rooms` exercised all 38 stops on PR #8 with the real local Worker, a mobile Chrome viewport and 11 HTTP clients. Every question recorded a 3/3/3/3 split. All 132 votes counted and 121 duplicate attempts were rejected. Rejoins restored saved answers. The tests checked HTTP and WebSocket responses, delayed reveals, no leaked figures or counts, zero-vote fallback, outages and closure. The latest local run took 137 ms from phone navigation to Joined and 58–223 ms from eleven concurrent HTTP submissions to the total appearing on the presenter. These local timings exclude the scan and mobile network.
- macOS Vision decoded four QR screenshots. The Worker dry run passed. No cloud deployment or mobile-data trial has taken place.

## Thomas’s physical retest

- [ ] Turn Wi-Fi off before launch. Cold-start both windows, camera and voice. Confirm labels and options on the audience display and zero presenter controls, counts or notes there.
- [ ] Use the real extended display at venue resolution. Exercise all gestures, mid-flight reversal, the neutral lock, manual freeze/resume, all seven Friday commands with and without local background music, and backups. Check the hold and reveal at all eleven checkpoints. Record misses, lag, stutter and extra moves. Compare the private header’s stage fps and internal resolution with tracking fps under the camera. Both are included in Save log.
- [ ] Teach naturally for two minutes with Cantonese and English, walking and pointing with one hand. Require zero accidental navigation. Save the presenter log and note room distance and lighting.
- [ ] With the approved preview online, scan from the back row on mobile data. Time scan to joined and tap to visible count. Reload a phone, try a duplicate, then interrupt Mac internet during a question. Continue by hands up, reconnect and verify the current question or reveal. Close the room.
