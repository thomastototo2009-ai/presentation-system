# Phase 2 visual direction: red blood cell → haemoglobin

**Thomas approved this direction.** The full journey (21 stops: human body → … → DNA → RNA → protein) is built on branch `phase2/full-journey`. It is reviewed in [docs/journey/JOURNEY.md](../journey/JOURNEY.md).

**Stage advance changed after Thomas's review: one input = one stop.** A press of next moves exactly one stop and then holds. Key repeat and extra presses can no longer carry the journey on to the end. See [JOURNEY.md, Stage advance](../journey/JOURNEY.md#stage-advance-fix-after-thomass-first-review).

This page is kept as the record of the approved slice. Stop numbers below are the slice's own (1–5); in the full journey they are stops 3, 4, 6, 7 and 8.

The slice runs live in Chrome and fully offline:

```
cd visual && npm run serve
```

Then open http://127.0.0.1:8080/ on the big screen. **F** goes fullscreen, **→** goes forward, **←** goes back.
For details, see [visual/README.md](../../visual/README.md).

## What to look at

| Stop | Still (1080p) | 4K still (native render) |
|---|---|---|
| 1 · Blood flow | [stop0](stop0-blood-flow-1920x1080.jpg) | [4K](stop0-blood-flow-3840x2160.jpg) |
| *fly to the cell* | [flyto-0.55](flyto-0.55-1920x1080.jpg) | |
| 2 · Red blood cell | [stop1](stop1-red-blood-cell-1920x1080.jpg) | [4K](stop1-red-blood-cell-3840x2160.jpg) |
| *transition in: dive, membrane, crowd, arrive* | [dive-1.30](dive-1.30-1920x1080.jpg) · [membrane-1.47](membrane-1.47-1920x1080.jpg) · [crowd-1.60](crowd-1.60-1920x1080.jpg) · [arrive-1.85](arrive-1.85-1920x1080.jpg) | |
| **3 · Haemoglobin (the stage under review)** | [stop2](stop2-haemoglobin-1920x1080.jpg) | [4K](stop2-haemoglobin-3840x2160.jpg) |
| *transition out: surfaces turn to glass* | [reveal-2.50](reveal-2.50-1920x1080.jpg) | |
| 4 · Oxygen binding | [stop3](stop3-haem-o2-1920x1080.jpg) | [4K](stop3-haem-o2-3840x2160.jpg) |
| *the β chain unspools* | [unspool-3.45](unspool-3.45-1920x1080.jpg) · [unspool-3.70](unspool-3.70-1920x1080.jpg) | |
| 5 · Amino-acid sequence | [stop4](stop4-sequence-1920x1080.jpg) | [4K](stop4-sequence-3840x2160.jpg) |

**Video.** [journey-1920x1080.mp4](journey-1920x1080.mp4) records the journey forward through all five stops, with a 3 s hold at each stop: 1080p, 30 fps, deterministic frames. Use **←** in the live page to see the reverse path.

The stage you asked for is stop 3. Stops 2 and 4 are its transitions in and out. Stops 1 and 5 are just enough context to show how this stage joins the journey on either side.

## Proven on screen

These are rendered and checked on this Mac (MacBook Air M4, Chrome, Metal GPU).

- **Real structure.** The haemoglobin is PDB **2DN1** (oxy-haemoglobin, 1.25 Å), biological assembly 1, licence **CC0**. The source, citation, checksum and licence quotes are in [visual/assets/hemoglobin/CREDITS.md](../../visual/assets/hemoglobin/CREDITS.md).
  - Surfaces, backbone, haems, iron and bound O₂ all come from the deposited atoms. Nothing is hand-modelled.
  - Checks:
    - Fe–O₂ distance 1.8 Å;
    - each haem is matched to its own chain through the proximal histidine (Fe–NE2 2.06 Å);
    - β chain of 146 residues; β6 is Glu.
- **Real cell shape.** The red cell is the Evans–Fung (1972) biconcave profile of an 8 µm disc, and the flow uses a Poiseuille speed profile.
- **Cinematic, reversible fly-to.** Every frame is a function of one story position. Going back replays the same path in reverse at 1.8× speed and lands exactly on the previous stop.
  - The presenter's rotate, zoom and pan ease out during a fly-to, so a transition never starts with a snap.
- **Few, large English labels.**
  - One title and one subtitle per stop, plus at most three tags with leader lines.
  - Sized in screen-height units, so they keep their proportion on any screen.
  - The labels are HTML, so they stay sharp at native resolution.
- **Smooth at 60 fps** on the M4, at 1080p and on a 4K screen. Adaptive resolution picks the render size at load, before the audience sees anything (numbers below).
- **Offline.** With all network access blocked, the page made 26 local requests, 0 external requests, and had 0 errors.
- **Stable.**
  - A 4-minute soak of six full journeys, with rotate, zoom, pan and reset at every stop. Memory stayed flat at about 20 MB.
  - The Phase 1 state hand-off (`applyState`) was driven forward, frozen and back.
- **Phase 1 untouched.** No gesture or voice code was changed.

| Screen | Internal render | Result |
|---|---|---|
| 1080p | 1920×1080 | 60 fps at every stop and transition |
| 4K | about 1980×1115, chosen automatically | 60 fps at every stop and transition |
| 4K, forced native 3840×2160 | 3840×2160 | 24–42 fps, too heavy for the M4 Air |

## Needs your judgement

1. **Overall style.** It is a clean, stylised "product keynote" look: glossy surfaces and dark backgrounds, not a photoreal microscope look. Is this the direction?
2. **Colours.** α chains are cyan, β chains are violet, haem is red, and iron is amber.
3. **"≈ 280 million in every red blood cell".**
   - I calculated it as MCH 30 pg ÷ 64.5 kDa. Many textbooks say 270 million.
   - Choose one; the label is a one-line change.
4. **Artistic density.**
   - Cells in the artery and haemoglobin inside the cell are shown sparser than real life. Real haemoglobin is packed about 70 Å apart; here it is ≥ 92 Å.
   - This lets the camera fly through. Acceptable?
5. **Backbone drawn as tubes.** Stop 4 shows the protein chain as smooth tubes, not textbook ribbon helices. Tubes read better at distance. Do you want ribbons?
6. **Stop 4, "Oxygen binding", is one stop I added.** It is the clearest picture of *why* haemoglobin matters. It is also the busiest frame in the slice. Keep it, simplify it, or drop it?
7. **Stop 5 residue labels (Val, His, Leu, Thr, Pro, Glu).** These are the first six amino acids of the β chain. Glu6 is the sickle-cell position, which may get ahead of Part 2 content. Keep them, or show only the line of beads?
8. **Label wording.** All titles and subtitles are now in [visual/src/captions.js](../../visual/src/captions.js). Please check them for your teaching language.
9. **Gentle camera drift at stops 2 and 3.** Small, bounded breathing motion, so the screen never looks frozen. It stops when the presenter freezes the view. Do you like it?
10. **Venue screen.**
    - Resolution is still unknown. On a 4K screen this Mac renders at about 1080p-class and upscales. The 4K stills show what a stronger machine would render.
    - At rehearsal, press **H** to see the resolution chosen.
11. **Frozen.** I mapped `frozen` to pause the flow and the drift while still allowing rotate and zoom. Is that what frozen should mean on stage?
12. **Transition timing.** The fly-ins take 4.4 s, 6.2 s, 3.8 s and 5.8 s. Change any that feel too slow or too fast for your talking pace.

## Built after approval

- **Human → vessels**, at the start of the journey. It uses BodyParts3D 4.0 (CC BY 4.0, attribution recorded).
- **DNA → transcription → translation**, at the end:
  - procedural B-DNA validated against PDB 1BNA (CC0);
  - real HBB sequences from NCBI RefSeq;
  - five question stops.
- See [docs/journey/JOURNEY.md](../journey/JOURNEY.md).
