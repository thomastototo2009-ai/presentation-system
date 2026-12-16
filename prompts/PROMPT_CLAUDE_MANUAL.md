# Prompt for Claude (VS Code) — user manual design

Given to Thomas in chat 2026-12-16 after he rejected Muse's own manual drawings
("依家核突到喊，你俾指令詞claude做"). Attach Thomas's two line-art gesture
reference images when pasting. Muse QA's the draft when it returns.

```
You are the visual lead. Design a user manual (3 pages, 16:9) for our gesture-controlled 3D presentation system, in the line-art hand-icon style of the two reference images I am attaching: white background, clean blue line-drawn hands, small orange arrows/marks showing movement direction. Draw the hands yourself in that style — do not copy the reference artwork (one is Adobe Stock, copyrighted).

Read SPEC_CONTROLS.md in this repo for the confirmed gestures. The manual must illustrate all eight, one clear hand diagram each:
1. Clutch: hold left fist = rotate/pan enabled, release = off
2. Rotate: left fist + right pinch-drag
3. Pan: left fist + right open-palm drag
4. Zoom: two-hand pinch, spread = in, close = out (no fist needed)
5. Next stage: both index fingers pointing down for 0.5 s
6. Previous stage: both index fingers pointing up for 0.5 s
7. Reset view: hold two-hand triangle
8. Neutral position: relax both hands in view after each stage change to prevent double jumps

Page 3: voice command table (Friday, next/previous stage, zoom in/out, reset view, freeze/resume) and setup notes: MacBook in a fixed gesture zone ~1-2.5 m in front, Center Stage off, wired USB-C/HDMI extended display (never mirror), watch backlight from the big screen, keyboard/mouse backup for everything.

Text: Traditional Chinese main, short English line under each gesture. Quality bar is product-launch keynote, not a school handout: premium spacing, typography, alignment. Deliver HTML/CSS source plus a rendered PDF, inspect every page yourself for overlap/overflow/clipping before delivering, and show me page previews. Work on a branch, do not merge.
```
