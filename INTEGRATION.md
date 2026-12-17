# Journey integration and room test

Branch `integration/journey-rooms` starts at main `f1c6f20`. Keep the PR open until Thomas retests. The controls use the public API of the unchanged visual in this checkout. Later revisions to the visual need a repeat of these checks.

## Running the lesson

In the prepared worktree run `npm start` and open [the presenter](http://127.0.0.1:4173/) in Chrome. For fresh setup and control mappings see [README](README.md). Only the audience window renders Three.js. Move it to the extended display and press Enter. Keep the MacBook presenter visible.

- Point both index fingers down for next and up for previous. Hold for 500 ms. Relax both hands in view until **Idle**. An opposite input during a flight returns to its start. Repeated same-direction requests cannot queue further stops.
- The model holds still at a question. Navigation stays enabled. Forward movement reveals the answer in the scene and releases the key on phones. Backing out of an unanswered question closes voting without revealing it. Revisiting a revealed question keeps the original votes and answer.
- With no room, the local stage always shows lettered options at questions. Use hands up. A room needs internet on the Mac and student phones. They can use different networks. The presenter and models remain on loopback.
- With a configured Worker, select **Open room** at the opening or a question. Scan the QR to join anonymously or enter the six-digit code at the Worker home page. A tap commits one answer. The phone shows the saved choice. Only the presenter receives the distribution.
- If the room drops, continue presenting. The answer options remain available. Ask for hands while reconnecting. The presenter retries the latest checkpoint and forward reveals. During a partition the phone may show an old question until it reconnects. Do not rely on the count until the room is live again.
- Choose **Close room** before ending. Closing the presenter also attempts to close the room. The preview limits a room to 200 anonymous sessions. A four-hour alarm covers abrupt exits. A presenter reload starts a new session. Use the same browser on each phone for reconnects. Clearing storage or switching browsers creates another anonymous identity.

## Proposed answer choices for Thomas to review

The question text and order come from [the visual](visual/src/story.js). The platform source lesson uses different prompts. The following choices are authored for this journey in [journey.js](web/journey.js). [lesson.js](room/lesson.js) supplies the corresponding keys and explanations to the Worker.

| Stop | A | B | C | D | Key |
|---|---|---|---|---|---|
| 5 | DNA | Haemoglobin | Glucose | Water | B |
| 9 | No effect is possible | The protein always disappears | Its behaviour can change | — | C |
| 13 | T A C C A C | A T G G T G | U A C C A C | C A C C A T | A |
| 16 | Yes, inside the nucleus | Yes, on a ribosome | No, only RNA so far | — | C |
| 19 | Glycine | Methionine | Valine | Alanine | B |

## Optional answering setup

The local viewer can start without the platform checkout, Worker build or cloud credentials. For room engineering, point `ITP_REPO` in a local ignored `.env` at a checkout of interactive-teaching-platform with the feat/engineering commit `d72b58cc0e4e69f0128f3d8ab46de437d42077c5` and its npm workspace dependencies installed. The prepared worktree already points at that checkout.

1. `npm run room:build` reads the pinned Worker and contracts with git show, builds the five-question Lesson and type-checks it. Only ignored `.room-build/` contains the platform source. No platform visual is included.
2. `npm run test:rooms` runs the actual Worker locally with Wrangler, a temporary secret, Chrome and synthetic clients. `npm run room:check` checks the deployment bundle without publishing.
3. **Public deployment requires approval.** After approval, `npm run room:preview` uses the authenticated Cloudflare account to deploy a separate randomly named workers.dev Worker with a Durable Object, a secret and the three phone assets. Subsequent runs update that same preview. The command writes the endpoint and creation secret to ignored `.env.room`. Restart the presenter. Keep `.env*` and `.room-build/` private. Closing a room deletes its state and leaves the Worker deployed.
4. Check the public site from mobile data, confirm a real scan, and close the trial room. The preview URL is public. Anyone with the room code can join a live session. Use it for anonymous classroom feedback only.

The server sends only room traffic to the configured origin. The creation secret stays in Node. The host token stays off the stage and phones. A host-only sync command reconciles the checkpoint and forward reveals after an outage, including questions with no votes. Student joins, answer validation, persistent rounds, duplicate rejection, sockets and long polling use the platform backend. The student projection uses its stageView contract. The phone stores its session identifier locally for reconnects. No camera, microphone, notes, gesture logs or 3D assets are uploaded.

## Automated results on 16 December 2026

| Check | Evidence and limits |
|---|---|
| `npm test` | 20/20. Ten single moves each way, brief points ignored, 120 simulated seconds including single-hand teaching gestures with zero navigation. Friday actions traverse 1–21 and back. |
| `npm run test:journey` | Headless Chrome on the Apple M4, 1920 × 1080. The first full run averaged 60.0 animation frames/s, 16.7 ms p95, through all 21 stops with repeated Next during each flight. The repeat averaged 59.9 fps with 16.7 ms p95. Adaptive resolution went down to 1486 × 836 internally. MediaPipe ran against a synthetic feed without hands at 19–20 tracking fps on the first run and 8–20 on the repeat, with local Vosk listening. Synthetic landmarks then drove rotate, pan, zoom in and out, triangle reset, previous and next through the real scene. A further six-stop run with the private timing display averaged 59.7 fps, reached 1344 × 756 internally and dipped to 6 tracking fps. Frame callbacks measure browser cadence. Real two-hand inference and external display timing remain unmeasured. |
| `npm run test:browser` and `node tests/microphone.js` | Fresh browser contexts with external requests blocked. Camera, speech, stage reload, keyboard, mouse, privacy, lockout and a synthetic microphone command passed. Wi-Fi hardware stayed unchanged. |
| `npm run test:speech` | 70/70 synthetic commands. Two minutes of mixed synthetic Cantonese and English produced zero executions. |
| `npm run test:rooms` | One mobile Chrome viewport and eleven HTTP clients on loopback. Twelve votes split 3/3/3/3. Eleven duplicate submissions rejected. Rejoining restored identities and the saved choice. WebSocket and forced HTTP fallback passed. Five checkpoints, host-only counts, deferred keys, no-vote reveal, simulated presenter outage, recovery and closure passed. Two runs took 84–126 ms to join and 73–104 ms from eleven concurrent submissions to the displayed total. These are local timings. |
| QR and packaging | macOS Vision decoded a room URL with only the six-digit code from the audience screenshot. Wrangler dry run passed. No live cloud or carrier timings yet. |

## Thomas’s physical retest

- [ ] Turn Wi-Fi off before launch. Cold-start both windows, camera and voice. Confirm labels and options on the audience display and zero presenter controls, counts or notes there.
- [ ] Use the real extended display at venue resolution. Exercise all gestures, mid-flight reversal, the neutral lock, manual freeze/resume, all seven Friday commands and backups. Check the hold and reveal at all five checkpoints. Record misses, lag, stutter and extra moves. Compare the private header’s stage fps and internal resolution with tracking fps under the camera. Both are included in Save log.
- [ ] Teach naturally for two minutes with Cantonese and English, walking and pointing with one hand. Require zero accidental navigation. Save the presenter log and note room distance and lighting.
- [ ] With the approved preview online, scan from the back row on mobile data. Time scan to joined and tap to visible count. Reload a phone, try a duplicate, then interrupt Mac internet during a question. Continue by hands up, reconnect and verify the current question or reveal. Close the room.
