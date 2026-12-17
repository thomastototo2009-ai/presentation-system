# Journey integration and room test

Branch `integration/journey-rooms` follows main `b2fd207` (PR #7). Keep this follow-up unmerged until Thomas retests. The controls use the public API of the unchanged visual in this checkout. Later revisions to the visual need a repeat of these checks.

## Running the lesson

In the prepared worktree run `npm start` and open [the presenter](http://127.0.0.1:4173/) in Chrome. For fresh setup and control mappings see [README](README.md). Only the audience window renders Three.js. Move it to the extended display and press Enter. Keep the MacBook presenter visible.

- Point both index fingers down for next and up for previous. Hold for 500 ms. Relax both hands in view until **Idle**. An opposite input during a flight returns to its start. Repeated same-direction requests cannot queue further stops.
- The model holds still at a question. Navigation stays enabled. Forward movement reveals the answer in the scene and releases the key on phones. Backing out of an unanswered question closes voting without revealing it. Revisiting a revealed question keeps the original votes locked. Its answer stays hidden until the next forward advance.
- With no room, the local stage always shows lettered options at questions. Use hands up. A room needs internet on the Mac and student phones. They can use different networks. The presenter and models remain on loopback.
- With a configured Worker, select **Open room** at the opening or a question. Scan the QR to join anonymously or enter the six-digit code at the Worker home page. A tap commits one answer. The phone shows the saved choice. Only the presenter receives the distribution.
- If the room drops, continue presenting. The answer options remain available. Ask for hands while reconnecting. The presenter retries the latest checkpoint and forward reveals. During a partition the phone may show an old question until it reconnects. Do not rely on the count until the room is live again.
- Choose **Close room** before ending. Closing the presenter also attempts to close the room. The preview limits a room to 200 anonymous sessions. A four-hour alarm covers abrupt exits. A presenter reload starts a new session. Use the same browser on each phone for reconnects. Clearing storage or switching browsers creates another anonymous identity.

## Approved questions

`questions/questions.json` is Thomas’s original file. Keep it as the only editable question source. The presenter and audience use `questions/records.js` to read the records. The Worker build converts those records to the platform Lesson contract. Rebuild the Worker after any approved data update.

- Stops 5, 9, 13, 16 and 19 use Q-A1 through Q-A5 in order. The Question menu on the MacBook selects any approved record for the current hold, including Q-B1 through Q-B6. Choose before taking votes. Votes are keyed by question ID within the room.
- One Next shows the correct letter, option and reveal line over the next scene. No additional navigation step is required. The next scene remains interactive.
- On main the audience overlay hides the earlier visual prompts. Optional `context_en` is shown verbatim on screen and phone. Q-A5 mentions a codon chart. The 21-stop scene does not provide one. Leave scene graphics to Claude. Keep the cap at 21 until Thomas approves the proposed 33-stop journey in PR #8.
- The phone origin serves only the three phone assets and room routes. Before reveal the phone receives the active ID, code, stem, optional context and four options, plus its own response state. Only after advance does it receive `correct_index` and `reveal_en`. The presenter receives aggregate counts. Keep the local presentation server on loopback. The source dataset itself includes keys and must stay out of the phone assets.

## Optional answering setup

The local viewer can start without the platform checkout, Worker build or cloud credentials. For room engineering, point `ITP_REPO` in a local ignored `.env` at a checkout of interactive-teaching-platform with the feat/engineering commit `d72b58cc0e4e69f0128f3d8ab46de437d42077c5` and its npm workspace dependencies installed. The prepared worktree already points at that checkout.

1. `npm run room:build` reads the pinned Worker and contracts with git show, builds the eleven-question Lesson and type-checks it. Only ignored `.room-build/` contains the platform source. No platform visual is included.
2. `npm run test:rooms` runs the actual Worker locally with Wrangler, a temporary secret, Chrome and synthetic clients. `npm run room:check` checks the deployment bundle without publishing.
3. **Public deployment requires approval.** After approval, `npm run room:preview` uses the authenticated Cloudflare account to deploy a separate randomly named workers.dev Worker with a Durable Object, a secret and the three phone assets. Subsequent runs update that same preview. The command writes the endpoint and creation secret to ignored `.env.room`. Restart the presenter. Keep `.env*` and `.room-build/` private. Closing a room deletes its state and leaves the Worker deployed.
4. Check the public site from mobile data, confirm a real scan, and close the trial room. The preview URL is public. Anyone with the room code can join a live session. Use it for anonymous classroom feedback only.

The server sends only room traffic to the configured origin. The creation secret stays in Node. The host token stays off the stage and phones. A host-only sync command reconciles the checkpoint and forward reveals after an outage, including questions with no votes. Student joins, answer validation, persistent rounds, duplicate rejection, sockets and long polling use the platform backend. The student projection uses its stageView contract. The phone stores its session identifier locally for reconnects. No camera, microphone, notes, gesture logs or 3D assets are uploaded.

## Local checks on 17 December 2026

- `npm test` passed 20/20. The tests include ten single moves each way, brief points, 120 simulated seconds with zero accidental navigation and Friday actions across all 21 stops.
- `npm run test:journey` ran the 21-stop scene at 1920 × 1080 in headless Chrome on the M4 with Vosk listening and MediaPipe processing a synthetic feed without hands. Both runs averaged 60.0 browser callbacks per second with 16.7 ms p95 frame time. Adaptive rendering reduced internal resolution to 1689 × 950 on the repeat. Tracking samples at stops ranged from 16 to 20 fps. Synthetic landmarks drove rotation, pan, zoom in and out, roof reset and navigation through the real scene. A physical external display and real two-hand load remain unmeasured.
- `npm run test:browser` passed in a fresh browser context with external requests blocked. The Wi-Fi hardware stayed unchanged.
- `npm run test:rooms` exercised the local Worker with one mobile Chrome viewport and eleven HTTP clients. Across all eleven records, 132 votes counted with a 3/3/3/3 split on each. All 121 changed-choice duplicate attempts were rejected. Saved votes survived reconnects. WebSocket, forced HTTP fallback, pre-reveal privacy, presenter-only counts, a zero-vote round, room closure, opening during a reveal and outages spanning the reveal passed. The final run took 79 ms from local phone page navigation to Joined and 44–63 ms from eleven concurrent submissions to the displayed total. These measurements exclude QR scanning and carrier latency.
- macOS Vision decoded the QR on four audience screenshots. Only a local room address and six-digit code were present. `npm run room:check` passed the Worker packaging dry run. No live endpoint was created.

## Thomas’s physical retest

- [ ] Turn Wi-Fi off before launch. Cold-start both windows, camera and voice. Confirm labels and options on the audience display and zero presenter controls, counts or notes there.
- [ ] Use the real extended display at venue resolution. Exercise all gestures, mid-flight reversal, the neutral lock, manual freeze/resume, all seven Friday commands and backups. Check the default holds and reveals, the six manual Q-B selections and the three contexts. Record misses, lag, stutter and extra moves. Compare the private header’s stage fps and internal resolution with tracking fps under the camera. Both are included in Save log.
- [ ] Teach naturally for two minutes with Cantonese and English, walking and pointing with one hand. Require zero accidental navigation. Save the presenter log and note room distance and lighting.
- [ ] With the approved preview online, scan from the back row on mobile data. Time scan to joined and tap to visible count. Reload a phone, try a duplicate, then interrupt Mac internet during a question. Continue by hands up, reconnect and verify the current question or reveal. Close the room.
