# 0391: A small icon held closely

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`another icon of the same size`. After 0389 Kaizen's mixed check box still passed: code shows a dash, the set a tick, in a box of 16 pixels
on a dark fill. The two marks differ in a dozen pixels, under the twenty a variant may differ by. The handoff named it before, as the
picture check passing another icon of the same size and place.

## The decision

Where code draws an icon font's glyph (0389), the pixels inside it are held on their own: six or more far apart by more than 96 of 255,
after the usual pixel of play, make the glyph another icon, and its room counts against the variant (`plain` in `HOLD` in `pictures.ts`).
Kaizen's check box reads 18 of 24, its notification 0 of 40 and its button 45 of 45. An icon drawn as an SVG is not held so: it has no
glyph to find.
