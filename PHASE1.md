# Phase 1 engineering report

The Mac branch uses the clutch amendment in `7b85de7`. Thomas reported reversed hands, a missed triangle and difficult next-stage timing on the first room trial. Thomas subsequently reported that next stage still failed with palms pressed together in prayer (合十). The new occlusion handling awaits a physical trial.

## Room retest after the control fixes

Reload the presenter, reopen the stage and use the built-in camera with Center Stage off. Keep **Swap hand labels** unchecked. All gesture feedback stays on the presenter display.

1. Raise your left hand alone, then the right. Verify the names and shapes. Make a left fist, pinch and drag with the right hand, then open the right palm and drag. Release the fist mid-drag. The model should stop immediately. The opposite combination must not rotate or pan.
2. Move the view away from home. Keep the fingers together on each hand, slope both groups up and inward until their tips touch, and touch the horizontal thumb tips below. Leave a triangle of space between the hands. Look for **Triangle matched**, a 650 ms hold and exactly one reset. Return to neutral. Try separating the thumbs and check that no reset fires.
3. Begin at 01. Check that opening alone and a touch under 500 ms do nothing. Press the palms together in prayer (合十), wrists close and fingers pointing up. Start with both hands visible and try again with one hiding the other. Watch the **Next stage** hold counter and the highlighted **Armed · open within 3 s** message. Separate the hands sideways until the camera can see both. Try opening early and late in the countdown. Relax both hands in view for at least 200 ms between attempts. Ten attempts should end at 11. Separately test expiry by waiting over three seconds after arming. Opening then must do nothing. Separate and start a fresh hold.
4. If an attempt misses, click **Save log** promptly, before refreshing. Record the approximate time, distance and light. The JSON `distances` array keeps the last 1,200 samples at up to 10 Hz, even on failures. Each sample includes elapsed ms, detected hand labels and scores, current pose, status and triangle checks. A question mark marks an uncertain hand. A null triangle means no usable pair. Images, notes, raw coordinates and audio stay out of the log.

### Prayer detection and logs

- With two tracks, arming uses wrist spacing and upward fingers, independent of palm visibility and left/right confidence. The provisional maximum wrist gap is 1.35 mean palm sizes with a vertical offset of at most 0.8. Each hand needs at least three fingers pointing up within 40° of vertical with enough projected length.
- When one hand hides the other, a visible upright hand near the previous wrist midpoint continues the hold. If only one track is available from the start, a steady, narrow, edge-on upright profile can start the hold. This is an inference. A single view cannot prove two palms are touching. Test normal one-handed teaching movements for false arming.
- To advance, the camera must see two hands opening with a horizontal wrist gap of at least two palm sizes. After a hold inferred entirely from one profile, the hands must also separate to opposite sides of the original wrist. One hand alone cannot advance. After an advance, relax both hands in view until **Idle**.
- In **Save log**, look in `distances` for `handCount`, `wristDistance` in mean palm sizes, `prayerHoldMs`, `armedRemainingMs` and `hands[].fingerDegrees` (index through little finger, 0° straight up, positive toward preview right). A missing second wrist gives a dash on screen and null in the log. The sample also records the upright and edge-on profile checks. Save promptly after a miss.

### How to read triangle feedback

The presenter shows the first unmet check and the top and thumb gaps in units of mean palm size. The log includes all unmet checks, window height, width, horizontal offset, finger spacing and each side's roof and thumb projections. The initial limits allow a top gap up to 0.48 and thumb gap up to 0.44 palm units. `left` and `right` inside the triangle measurements refer to the two sides of the preview. Both triangle and prayer can use ambiguous hand labels. Rotate and pan require confident anatomical labels.

The worker still mirrors camera pixels. The camera adapter now reverses its reported labels once by default, following Thomas's observation. The previous test started after the labels had already been assigned. The new test starts with simulated detector output and checks both correct and reversed clutch combinations, crossed hands, reversed detection order and the manual override. The browser test also drives the camera callback with synthetic landmarks and verifies the presenter rows, missed-triangle log, one reset, delayed advance and neutral lock. The roof fixtures approximate the supplied illustration. No camera footage from the room was available for automated testing.

## Evidence on 16 December 2026

| Check | Observed result | Limit |
| --- | --- | --- |
| `npm test` | 20/20 tests passed. Ten simulated two-hand → one-hand → two-hand cycles produced exactly ten single advances. A 499 ms hold, an ordinary raised palm, horizontal or inverted fingers, stale frames and complete loss produced none. Brief contact, unarmed opening, interrupted or expired holds and repeated opening before neutral produced zero extra advances. | Simulated timings and landmark fixtures. No measured hand-to-display latency. |
| Disengagement | Two simulated minutes at 20 Hz, 2,400 idle, neutral, missing-hand or apart inputs, zero movement. Drag release, rebase, zoom, reset, boundaries and freeze checks passed. | No real movements, walking or occlusion measured. |
| `npm run test:browser` | Headless Chrome loaded MediaPipe WASM, analysed synthetic video, started local Vosk and rendered both windows. Verified stage reload, forwarded keyboard input, freeze, mouse drags, device options, note isolation and log download. Injected landmarks verified the highlighted countdown while one hand was hidden and the exported wrist and finger measurements. No external page requests observed with non-loopback HTTP(S) blocked. | Fake devices, new profile and one computer. No physical screen separation, Wi-Fi switch or real hands tested. |
| `npm run test:speech` | 70/70 synthetic command matches, zero wrong actions. 120 seconds mixed Cantonese and English without the prefix produced 29 non-empty final transcripts and zero executable commands. | Repeated scripted phrases with local Sinji and Samantha voices. Vosk receives PCM directly, skipping room acoustics and microphone. |
| `node tests/microphone.js` | One synthetic “Friday, next stage” WAV passed through the Chrome fake mic, AudioWorklet, Vosk and presenter. Exactly one advance. | One utterance. No real microphone or room. |

Browser tests use installed Chrome. Audio tests also require macOS say with Sinji and Samantha and FFmpeg. Generated clips stay in ignored test-results. The speech harness uses one English synthesiser at 150 through 195 words per minute in steps of five. It counts confident exact command results independently of frozen state and stop boundaries.

| Friday command | Synthetic correct | Real correct / 10 | Real misses | Wrong actions |
| --- | --- | --- | --- | --- |
| next stage | 10/10 | — | — | — |
| previous stage | 10/10 | — | — | — |
| zoom in | 10/10 | — | — | — |
| zoom out | 10/10 | — | — | — |
| reset view | 10/10 | — | — | — |
| freeze | 10/10 | — | — | — |
| resume | 10/10 | — | — | — |

## Engineering choices

- **Vosk selected.** The [small US English model](https://alphacephei.com/vosk/models) and [browser worker](https://github.com/ccoreilly/vosk-browser) are provisioned with the app. Local 16 kHz audio goes to a restricted grammar including bare commands and unknown speech so the decoder can reject input. Only a complete Friday phrase with word confidences of at least 0.90 for Friday and 0.70 for each remaining word executes. These are initial thresholds. Even a constrained recogniser may hallucinate the code word. Real mixed-language testing is essential.
- **Apple Speech** would need a native bridge and a [supported on-device recogniser](https://developer.apple.com/documentation/speech/sfspeechrecognitionrequest/requiresondevicerecognition). **Chrome explicit on-device recognition** depends on [browser support and local language packs](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/install_static). These alternatives received a documentation review only. Vosk passed the first offline software checks, so neither alternative was benchmarked. There is no cloud fallback.
- **Camera** uses a separate worker for MediaPipe and at most one outstanding frame. Frame age in the UI is capture-to-result time, excluding display latency. Stale frames or gaps over 220 ms cancel motion and pending holds. A lost hand never clears the neutral lock. A single usable upright track can sustain prayer. Losing all hands cancels arming.
- **Timings** in web/gestures.js are provisional except for the specified 500 ms palms hold. Initial activation takes 100 ms for rotation, 150 ms for pan, 200 ms for zoom and 650 ms for triangle. The 3 s window begins 500 ms after the first sustained prayer frame. Continuing to hold does not extend it. Intermediate opening poses and short classification changes are tolerated. Complete tracking loss, a competing control pose or expiry cancels navigation. Synthetic tests include a 499 ms hold and openings 3,000 and 3,001 ms after arming. Neutral must be visible for 200 ms after stage changes or a triangle reset. There is no reverse or swipe detector.
- **Displays** use one authoritative presenter state and a session-specific BroadcastChannel. Only the model transform, stop and frozen state travel to the stage. The stage has no camera, notes or control markup. The server binds to IPv4 loopback and serves local files. The Vosk wrapper requires dynamic JS evaluation in its worker. No third-party scripts are fetched at run time.

## Thomas's real-room sheet

Use the [launch guide](README.md#phase-1-on-macos). Record the date, camera, lights, screen resolution, cable, distance, browser and log name. Dashes below mean untested. Keep the preview in sight and record both success and perceived lag.

| Position | Zoom / 10 | Rotate / 10 | Pan and release | Lag, stutter, light or misses |
| --- | --- | --- | --- | --- |
| 1 m | — | — | — | — |
| 2 m | — | — | — | — |
| 2.5 m | — | — | — | — |
| 3 m | — | — | — | — |
| Beside screen | — | — | — | — |

1. Quit Chrome and stop the server. Disconnect Wi-Fi and other network uplinks, cold start and verify live gestures, speech and extended displays together. Check for stutter and presenter content leakage. Try the backup controls with camera and voice stopped.
2. At each position do ten zooms and ten rotations. Check pan, triangle reset, releasing the fist during a drag, covering one hand and returning at a new position. No jumps on reacquisition. Repeat at the chosen zone with the bright screen behind you. Record any necessary change of lighting or standing position.
3. Try opening alone and touching briefly. Both must leave the stop unchanged. From 01 perform ten deliberate holds and openings, returning to neutral each time. End at 11 with exactly ten single advances. Record distance, lighting, misses and any double jumps.
4. With camera and voice running and the model live, walk and teach normally for a timed two minutes. Avoid the code word and deliberate control shapes. Expect zero model movement, navigation and recognised commands. Use natural variations of the passage below throughout the two minutes.
5. At the chosen distance speak each command ten times. Record correct, missed and wrong actions separately in the table. Alternate freeze with resume and next with previous. Vary the view before reset. Save the log. Repeat any failure after documenting the change.

> 大家估吓，氧氣點樣由肺去到身體每一個細胞？去到 next stage，我哋會跟住一粒紅血球。想睇清楚入面嘅 haemoglobin，可以 zoom in。依家 zoom out，睇返條血管。記唔記得 previous stage 見到啲咩？如果我哋將個畫面 freeze，邊個可以指出邊度有氧氣？等大家答完就 resume。想睇返原本角度，可以 reset view。再諗深一層，蛋白質嘅 amino acid sequence 同 DNA 有咩關係？成熟紅血球冇細胞核，咁我哋應該返去邊個發育階段睇 DNA？
