# 0339: A stroke that does not scale

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`unscaled stroke`. A drawing's markup carries the paint its styles give each shape, and what styles give beyond paint
(a place, a form, a filter) makes the drawing can't compare, since the markup would draw it otherwise (`BEYOND` in
`render.ts`). `vector-effect: non-scaling-stroke` is among those. Sanity UI gives every icon's paths
`vector-effect: non-scaling-stroke` and a stroke width in CSS pixels, so the line is as wide at any size the icon is drawn
at. Its check box's tick and its button's spinner read can't compare in every value, the set showed the tick in the
unchecked box and black on black in the checked one, and the picture check flagged five of six check box variants and
half the button's.

## What was decided

A shape whose stroke does not scale is written with the stroke width it shows: its width divided by how much the drawing
scales it, where that is the same along both axes, and with no `vector-effect`. It then counts as paint. Where the drawing
is scaled differently along the two axes it stays can't compare.
