# Phase 1 engineering report

Thomas replaced the earlier stage gesture after repeated occlusion failures. The viewer now uses simultaneous index points in both directions. The physical acceptance gate remains open pending Thomas’s room retest.

## Room retest after the control fixes

Reload the presenter, reopen the stage and use the built-in camera with Center Stage off. Keep **Swap hand labels** unchecked. All gesture feedback stays on the presenter display.

1. Raise your left hand alone, then the right. Verify the names and shapes. Make a left fist, pinch and drag with the right hand, then open the right palm and drag. Release the fist mid-drag. The model should stop immediately. The opposite combination must not rotate or pan.
2. Move the view away from home. Keep the fingers together on each hand, slope both groups up and inward until their tips touch, and touch the horizontal thumb tips below. Leave a triangle of space between the hands. Look for **Triangle matched**, a 650 ms hold and exactly one reset. Return to neutral. Try separating the thumbs and check that no reset fires.
3. Begin at 01. Keep hands visible and slightly apart. Curl the other fingers and point both index fingers down for 0.5 s. Confirm a single advance, then relax both hands until **Idle**. Repeat for ten advances to 11. Point both index fingers up ten times, returning to neutral each time, to finish at 01. Record misses and extra steps separately.
4. If an attempt misses, click **Save log** promptly, before refreshing. Record the approximate time, distance and light. The JSON `distances` array keeps the last 1,200 samples at up to 10 Hz, even on failures. Each sample includes elapsed ms, detected hand labels and scores, current pose, status and triangle checks. A question mark marks an uncertain hand. A null triangle means no usable pair. Images, notes, raw coordinates and audio stay out of the log.

### Pointing feedback and false-trigger checks

- Watch **↓ Next stage** and **↑ Previous stage**. Each shows how many hands match. With both pointing the same way the active row shows elapsed time toward 500 ms. The move fires on reaching the threshold. Keep holding or reverse directly and verify there is no second move. Relax both hands in view for 200 ms to clear **Return to neutral**.
- At a middle stop try brief points both ways, mismatched directions, open hands, and pointing with one hand alone. Each must leave the stage unchanged. Confirm “Friday, next stage”, “Friday, previous stage”, N / Page Down and P / Page Up still work.
- Walk and teach naturally for two minutes. Point with one hand at the screen, including while the other hand is in view. Expect zero stage changes. Record the observed count, lighting and distance.
- The detector checks the projected knuckle-to-tip direction with a provisional tolerance of 35° from vertical. A clear point has a straight index and bent remaining fingers. The thumb can rest naturally away from the index tip. Both hands must be distinct. The direction is independent of the camera's left/right labels.
- In **Save log**, look for `handCount`, `hands[].direction`, `hands[].indexDegrees`, `pointHoldMs` and `locked` in the `distances` samples. Angles are measured clockwise from vertical up, with down near ±180°. Check `events` for the action, source and resulting stage.

### How to read triangle feedback

The presenter shows the first unmet check and the top and thumb gaps in units of mean palm size. The log includes all unmet checks, window height, width, horizontal offset, finger spacing and each side's roof and thumb projections. The initial limits allow a top gap up to 0.48 and thumb gap up to 0.44 palm units. `left` and `right` inside the triangle measurements refer to the two sides of the preview. Both triangle and pointing can use ambiguous hand labels. Rotate and pan require confident anatomical labels.

The worker still mirrors camera pixels. The camera adapter now reverses its reported labels once by default, following Thomas's observation. The previous test started after the labels had already been assigned. The new test starts with simulated detector output and checks both correct and reversed clutch combinations, crossed hands, reversed detection order and the manual override. The browser test also drives the camera callback with synthetic landmarks and verifies the presenter rows, missed-triangle log, one reset, both navigation directions and neutral lock. The roof fixtures approximate the supplied illustration. No camera footage from the room was available for automated testing.

## Evidence on 16 December 2026

| Check | Observed result | Limit |
| --- | --- | --- |
| `npm test` | 18/18 tests passed. Ten holds moved 01 → 11 and ten moved 11 → 01, one move per hold. Both directions rejected 499 ms holds. Lost hands, stale frames, prolonged points and switching directly without neutral produced no extra moves. | Synthetic landmarks and timestamps. No physical latency measurement. |
| Teaching movements | Zero stage changes in 120 simulated seconds at 20 Hz (2,400 frames). Included sustained single-hand pointing up, down and sideways, a visible free hand, opposed points, close and separated palms, and absent hands. | Scripted landmark sequences. Real teaching movements remain untested. |
| `npm run test:browser` | Headless Chrome loaded MediaPipe WASM, analysed synthetic video, started local Vosk and rendered both windows. Verified stage reload, forwarded keyboard input, freeze, mouse drags, device options, note isolation and log download. Injected landmarks verified the single-hand count, both direction timers, one move each way, neutral lockout and exported pointing samples. No external page requests observed with non-loopback HTTP(S) blocked. | Fake devices, new profile and one computer. No physical screen separation, Wi-Fi switch or real hands tested. |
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
- **Camera** uses a separate MediaPipe worker with at most one outstanding frame. Frame age in the UI is capture-to-result time, excluding display latency. Tracking loss or a gap over 220 ms cancels the current hold and preserves the neutral lock.
- **Timings** in web/gestures.js are 500 ms for each stage direction, 100 ms for rotation, 150 ms for pan, 200 ms for zoom and 650 ms for triangle. Stage changes and triangle reset require 200 ms of visible neutral hands before the next gesture. Neither swiping nor bringing palms together navigates.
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
3. Perform the ten-down and ten-up test above. Record successful moves out of ten for each direction, any misses or double jumps and the final stage. Check brief and one-handed points from a middle stop.
4. With camera and voice running and the model live, walk and teach normally for a timed two minutes, including natural single-hand pointing. Avoid the code word and deliberate control shapes. Expect zero model movement, navigation and recognised commands. Use natural variations of the passage below throughout the two minutes.
5. At the chosen distance speak each command ten times. Record correct, missed and wrong actions separately in the table. Alternate freeze with resume and next with previous. Vary the view before reset. Save the log. Repeat any failure after documenting the change.

> 大家估吓，氧氣點樣由肺去到身體每一個細胞？去到 next stage，我哋會跟住一粒紅血球。想睇清楚入面嘅 haemoglobin，可以 zoom in。依家 zoom out，睇返條血管。記唔記得 previous stage 見到啲咩？如果我哋將個畫面 freeze，邊個可以指出邊度有氧氣？等大家答完就 resume。想睇返原本角度，可以 reset view。再諗深一層，蛋白質嘅 amino acid sequence 同 DNA 有咩關係？成熟紅血球冇細胞核，咁我哋應該返去邊個發育階段睇 DNA？
