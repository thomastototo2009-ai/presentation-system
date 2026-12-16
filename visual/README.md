# Visual slice: red blood cell → haemoglobin (Phase 2 direction)

This is the audience ("big screen") view for one stretch of the journey, built to a keynote standard. It doesn't depend on Phase 1 and runs fully offline: three.js is vendored, the assets are local, and type uses the Mac's system font.

```
cd visual
npm install          # only needed for the capture tools; the page itself needs no install
npm run serve        # http://127.0.0.1:8080/
```

Open it in Chrome on the big screen. **F** toggles fullscreen and **H** shows frame rate and story position (development only; it's off by default).

## The five stops

Each stop is a guided position. You can rotate and zoom freely at a stop; **next** flies to the following stop.

| # | Stop | Fly-in | What is on screen |
|---|---|---|---|
| 1 | Blood flow | — | Inside a small artery. Red cells stream past, fastest on the axis (Poiseuille profile). |
| 2 | Red blood cell | 4.4 s | Fly alongside one cell and match its speed. It turns to show its biconcave shape (Evans–Fung 1972 profile). |
| 3 | Haemoglobin | 6.2 s | Dive into the membrane. Inside, the cell is crowded with haemoglobin; settle on one real 2DN1 tetramer with α and β chains coloured. |
| 4 | Oxygen binding | 3.8 s | Surfaces turn to glass, revealing the backbone and all four haems. Fly into one β-chain haem: porphyrin ring, Fe²⁺, bound O₂. |
| 5 | Amino-acid sequence | 5.8 s | Everything except that β chain leaves. Its backbone becomes 146 beads and unspools, N-terminus first, into a line. |

**previous** replays the same path backwards at 1.8× speed. Every visual parameter is a pure function of one story position `s` (0–4), so reverse playback is exact and frames can be captured deterministically.

## Controls in this slice (backup only; gestures and voice belong to Phase 1)

| Input | Action |
|---|---|
| → · Space · PageDown | next |
| ← · PageUp | previous |
| R | reset view (eases back over 1.1 s) |
| 1–5 | jump to a stop (flies through the stops in between) |
| drag / right-drag or shift-drag / wheel | rotate / pan / zoom |

URL options:

- `?input=none` switches off keyboard and mouse when a host app drives the page.
- `?stop=N` starts at stop N (0-based).
- `?adaptive=0` turns off adaptive resolution (see Performance).
- `?q=<scale>` sets a fixed internal render scale.
- `?maxpx=<pixels>` raises or lowers the internal pixel cap (default 2560×1440).

## Integration contract (for Codex and Phase 1)

`window.presentation` is the whole API. Nothing in Phase 1 was changed. Two ways to drive it; **use one or the other, not both**:

**1. Absolute state: a drop-in for the Phase 1 stage renderer** (`web/view.js` → `render(state)`):

```js
presentation.applyState({ stage, yaw, pitch, scale, x, y, frozen })  // same object the presenter broadcasts
```

- Phase 1 sign conventions are mapped for you. Stage is 1-based and clamped to this slice's 5 stops.
- View changes ease with a ~110 ms time constant, so a home/reset or stage change never snaps.
- A stage change triggers the fly-to.
- `frozen` pauses ambient motion (flowing cells, camera drift).

**2. Imperative:**

| Call | Meaning |
|---|---|
| `next()` / `previous()` / `goTo(i)` | Navigate; `i` is 0-based. |
| `reset()` | Ease the view back to the stop's scripted pose. |
| `rotate(dAz, dPol)` | Radians; positive az orbits the camera right, positive pol lifts it. |
| `zoom(factor)` | Factor > 1 moves closer; clamped to 0.45–3.5. |
| `pan(dx, dy)` | View fractions; positive moves content right/up; clamped to ±0.8. |
| `setFrozen(bool)`, `state()` | `state()` returns `{stop, name, s, transitioning, frozen}`. |
| `renderInfo()` | Returns `{width, height, scale}`, the internal 3D resolution. |

- An event fires on arrival at a stop: `presentation:stop` with detail `{index, id, name}`.
- Rotate, zoom and pan are ignored during a fly-to. The fly-to always starts from wherever the presenter left the view.

**three.js version:**

- This slice vendors **r187** and uses r162+ features (`NeutralToneMapping`, the split `three.core.js` build).
- Phase 1 pins **0.180.0** for its placeholder.
- When they merge, the stage page should load this slice's vendored copy. Its import map is in `index.html`.

## Performance (MacBook Air M4, measured 2026-12-16)

`npm run capture:perf`; Chrome headless with the Metal GPU, whose vsync caps it at 60 fps.

| Screen | Internal 3D resolution | Stops and transitions (average fps) | p95 frame time |
|---|---|---|---|
| 1920×1080 | 1920×1080 | 60 everywhere | ≤ 17.7 ms |
| 4K, adaptive (default) | picked at load: about 1982×1115 (scale 0.77), sometimes 1791×1007 | 60 everywhere | ≤ 17.6 ms |
| 4K, fixed 2560×1440 (`?adaptive=0`) | 2560×1440 | 46–60 (haemoglobin stops are the heaviest) | ≤ 43 ms |
| 4K, native (`?adaptive=0&maxpx=8294400`) | 3840×2160 | 24–42 | ≤ 66 ms |

**Adaptive resolution.** At load, the page times the heaviest phases against the GPU. It
steps the internal render scale down (by ×0.88 each step, floor 0.7) until they fit inside a
frame, all before the first frame is shown. If the live loop still drops below about 54 fps
for a second, the scale steps down once more and stays there. It only ever steps down, so the
picture never pumps; each step costs one dropped frame of about 0.1 s.

- Labels are HTML and stay sharp at native resolution, whatever the internal 3D resolution.
- At rehearsal, press H to see the resolution and scale the venue machine settles on. Then
  lock it with `?adaptive=0&q=<scale>` so the show cannot change mid-flight.
- All shaders compile in a warm-up pass at load, so there are no first-use hitches
  mid-transition.
- The 4K stills in `docs/direction/` are native 4K renders. They show what a stronger GPU
  would produce. On the M4 Air driving a 4K screen, the live picture is upscaled from about
  1080p-class, so it is slightly softer.

## Files

| Path | Contents |
|---|---|
| `src/main.js` | Renderer, loop, public API, keyboard and mouse backup |
| `src/director.js` | Stops, timings, reversible playback, labels per stop |
| `src/bloodWorld.js` | Vessel, flow, red cells (µm units) |
| `src/moleculeWorld.js` | Crowd, haemoglobin, haem close-up, sequence (Å units) |
| `src/hemoglobin.js` | Data loader, surface and glass material, ribbons, haem |
| `src/post.js` | Two-world cross-fade, bloom, tone mapping, vignette, grain |
| `src/labels.js` | Projected HTML labels with leader lines |
| `src/camera.js` | Scripted pose plus presenter offsets |
| `assets/hemoglobin/` | PDB 2DN1 source file and derived data; see its `CREDITS.md` |
| `tools/build-hemoglobin.mjs` | Rebuilds derived data from the PDB file (reproducible) |
| `tools/vendor-three.mjs` | Copies the exact three.js files used |
| `tools/serve.mjs` | Offline static server |
| `tools/capture.mjs` | `stills`, `video` and `perf` at chosen resolutions |
| `CREDITS.md` | Every external asset, its licence, and the science references |
