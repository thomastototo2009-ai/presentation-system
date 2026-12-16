# Phase 1 engineering report

The Mac branch uses the clutch amendment in `7b85de7`. The gate awaits Thomas's physical mock lesson.

## Evidence on 16 December 2026

| Check | Observed result | Limit |
| --- | --- | --- |
| `npm test` | 10/10 tests passed. Ten 500 ms holds produced exactly ten single advances. Brief contact, unarmed opening, interrupted or expired holds and repeated opening before neutral produced zero extra advances. | Simulated timings and landmark fixtures. No measured hand-to-display latency. |
| Disengagement | Two simulated minutes at 20 Hz, 2,400 idle, neutral, missing-hand or apart inputs, zero movement. Drag release, rebase, zoom, reset, boundaries and freeze checks passed. | No real movements, walking or occlusion measured. |
| `npm run test:browser` | Headless Chrome loaded MediaPipe WASM, analysed synthetic video, started local Vosk and rendered both windows. Verified stage reload, forwarded keyboard input, freeze, mouse drags, device options, note isolation and log download. No external page requests observed with non-loopback HTTP(S) blocked. | Fake devices, new profile and one computer. No physical screen separation, Wi-Fi switch or real hands tested. |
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
- **Camera** uses a separate worker for MediaPipe and at most one outstanding frame. Frame age in the UI is capture-to-result time, excluding display latency. Stale frames or gaps over 220 ms cancel motion and pending holds. A lost hand never clears the neutral lock. Touching palms can occlude one another. Watch the labels and armed indicator when evaluating misses.
- **Timings** in web/gestures.js are provisional except for the specified 500 ms palms hold. Initial activation takes 100 ms for rotation, 150 ms for pan, 200 ms for zoom and 650 ms for triangle. Open within 1.2 s of the armed hold. Neutral must be visible for 200 ms after stage changes or a triangle reset. There is no reverse or swipe detector.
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
