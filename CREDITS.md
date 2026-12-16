# Phase 1 credits

The single torus knot is generated at runtime using Three.js. There are no third-party meshes, textures, teaching slides, photos, prerecorded speech, web fonts or icons. The test stop numbers and notes are HTML text.

| Component | Source | Licence |
| --- | --- | --- |
| Three.js 0.180.0, including TorusKnotGeometry | [mrdoob/three.js r180](https://github.com/mrdoob/three.js/tree/r180) | [MIT](https://github.com/mrdoob/three.js/blob/r180/LICENSE) |
| @mediapipe/tasks-vision 0.10.22-rc.20250304, JS and WASM | [MediaPipe Tasks Vision](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.22-rc.20250304) | [Apache-2.0](https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE) |
| Google Hand Landmarker float16 v1, palm detector and landmark detector | [Google model bundle](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task), [model overview](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) | Apache-2.0 per [matching SHA-256 model record](https://huggingface.co/ipsilondev/mediapipe-hand-landmarker). This attribution uses a third-party record. No separate licence file inside the Google task bundle. |
| Vosk recogniser and vosk-browser 0.0.8 worker/WASM | [Alpha Cephei](https://github.com/alphacep/vosk-api), [C. O’Reilly browser wrapper](https://github.com/ccoreilly/vosk-browser) | Apache-2.0 for both |
| vosk-model-small-en-us-0.15 | [official model list and licence](https://alphacephei.com/vosk/models), [original ZIP](https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip) | Apache-2.0. Repacked locally as a gzip tar archive, unchanged weights. |
| uuid 9.0.0 via vosk-browser | [uuidjs](https://github.com/uuidjs/uuid/tree/v9.0.0) | MIT |
| playwright-core 1.56.1 for tests | [Microsoft Playwright](https://github.com/microsoft/playwright/tree/v1.56.1) | Apache-2.0 |

See [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). The npm lockfile pins package integrity. The setup script pins both model hashes. Downloads stay local and are excluded from version control.

Tests use the installed Chrome binary and its simulated devices, macOS system voices Sinji and Samantha under the installed Apple software terms, and [FFmpeg](https://ffmpeg.org/legal.html) under GPL-3.0-or-later for the installed build. These tools and synthetic audio are not distributed. No real camera or microphone samples are included.
