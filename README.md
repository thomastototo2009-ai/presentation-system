# Presentation System

Gesture-controlled (primary) and English voice-controlled (secondary) 3D teaching presentation, independent of Jarvis. Product-launch-keynote quality bar; no deadline, quality first.

Journey (guided stages, free rotate/zoom within each): human body → blood vessels / blood flow → red blood cell → haemoglobin → amino-acid sequence → DNA / transcription.

- Audience: gifted senior-secondary students who have not yet learned DNA. English labels only.
- Runs locally and offline on a MacBook Air M4 connected to a big screen (extended display: clean 3D for students, presenter view on the MacBook).
- Presenter walks and talks freely; controls engage only in a fixed gesture zone in front of the MacBook built-in camera.

Start here: `STATUS.md` (where we are), `KICKOFF_BRIEF.md` (locked decisions, phase gates, acceptance tests), `SPEC_CONTROLS.md` (confirmed gesture + Friday voice controls), `research/VOICE_AND_ASSETS_SUMMARY.md`, `prompts/` (ready-to-paste agent prompts).

Work split: Muse (VM) coordinates and QA; Claude Code in VS Code leads visuals; Codex in VS Code leads engineering/integration; Thomas owns teaching direction, real-room testing and final acceptance.

## Integrated journey on macOS

Use the integration worktree with Node.js 22.9+ and desktop Chrome. The prepared Mac worktree includes the packages and both local models. The optional [phone room](INTEGRATION.md) requires separate setup.

**Fresh checkout only** — while connected, run `npm ci --ignore-scripts` and `npm run models`. The setup script verifies the original downloads by SHA-256 and repacks the Vosk ZIP. Retain `node_modules/` and `models/` for offline use. The Git repository alone does not include those binaries. See [credits](CREDITS.md).

**Every presentation** — run `npm start`, then open [the local presenter](http://127.0.0.1:4173/) in Chrome. No package installation, external server, account or speech service is needed at launch. Stop the server with Ctrl-C after closing the windows.

1. Select extended displays in macOS. Open the stage from the presenter, move the new window to the audience display and double-click it or press Enter for fullscreen. The audience sees the 38-stop journey. The current stop panel on the MacBook doubles as the mouse pad. Only the camera preview is mirrored. Leave the presenter visible. A stage reload receives the current state. After reloading the presenter, reopen the stage.
2. Turn Center Stage off in macOS. Start camera, allow access, then select the MacBook camera or a connected USB camera. Raise one hand at a time and check the anatomical label. Leave **Swap hand labels** unchecked on the built-in camera. It is an override for a reversed feed. Keep both hands visible at comparable depth.
3. Start voice separately and wait for **Listening**. Say “Friday, next stage” as one utterance, then pause. The other six commands are previous stage, zoom in, zoom out, reset view, freeze and resume. Only final, confident matches with the prefix execute. Saying the code word on its own never arms a later sentence.
4. Use **Save log** before reloading. The local JSON contains elapsed milliseconds, action events, recognised commands sampled tracking status, stage frame rate and internal render size. The latest 1,200 diagnostic samples include hand count, index directions and angles, pointing hold timing and lock state, normalised triangle distances, hand labels and reasons for a missed match. It excludes notes, raw speech, images and raw landmark coordinates. An event is one applied control update. One drag can produce many events. Count the attempts separately using [the room checklist](PHASE1.md).

| Action | Gesture | Keyboard | Mouse on presenter |
| --- | --- | --- | --- |
| Rotate | Hold left fist, pinch and drag right hand | Arrows | Drag |
| Pan | Hold left fist, drag open right palm | WASD | Right-drag or Shift-drag |
| Zoom | Pinch with both hands, hold briefly, spread or close | + / − | Wheel or buttons |
| Next | Point both index fingers down for 0.5 s | N / Page Down | Next |
| Previous | Point both index fingers up for 0.5 s | P / Page Up | Previous |
| Reset current view | Group fingers like a roof, touch fingertips above and horizontal thumbs below, then hold 0.65 s | R | Reset |
| Freeze / resume | None | F / U | Freeze / Resume |

Release the fist or drag shape to stop a drag. Release either pinch to stop zoom. For pointing, keep the other fingers curled and watch the two direction rows. After navigation or a triangle reset, relax both hands in view until **Idle**. Freeze blocks model and navigation input through all paths until resume. Stop camera and voice separately to release devices. The backups work with both devices off. Keyboard shortcuts also work in the audience window and are suppressed when typing presenter notes or using a form field.

Wait for **In flight** to clear before advancing again. Repeating the same direction during a flight has no effect. The opposite direction returns to the origin. Each stop starts with a fresh view.

Each of the 11 questions and its following reveal hold the model still. Both use the visual’s own card. Ask students to answer by phone or raise their hands for A–D. Advance once to reveal. Manual freeze still requires Resume. The audience sees options on questions and a QR invitation at the opening and questions when a room is live. Counts and response bars stay on the MacBook.

**Background music** is optional. Choose a local audio file in the presenter and press Play. The player loops and has its own volume and pause controls. Choose the file again after reloading. Keep audio out of Git.

See [integration setup and acceptance checks](INTEGRATION.md) and the [earlier control trials](PHASE1.md).
