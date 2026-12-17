# 0273. A frame that turns keeps its own sizes

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-15 ("Yes, 16,500"). The owner has not read it. This
record was written before any code for it.

## What was wrong

Figma keeps a frame's sizing along its direction and across it. When a row turns to a
column, every size changes places: the layers' in it, which the plugin gives back since
2026-12-12, and the frame's own, which it did not. A full-width row that turned to a
column had a fixed height and hugged its width. The run that drew it gave the contract
the drawn height where it said none, so code was then asked "by hand" for 48px. Seen on
Backpack's disabled link button on 2026-12-15, once 0272 drew it as a column.

## Decision

**`drawFrame` in the plugin's `look.ts` gives a frame that turns its own two sizes back,**
as it does for the layers in it. The stand-in frame in `packages/plugin/test` swaps its
own two sizes on a turn, as Figma was seen to.

**A layer Figma hides has no word on its width or height** (`veiled` in `evaluate.ts`):
Figma lays it out nowhere, and a hidden text turned with its frame kept a width of its own
(205px, then 320px) that the run that drew it gave the contract, and code was asked for.

## What it costs

Two lines in `drawFrame` and one in the stand-in. A set drawn before keeps the swapped
sizes: `--prefer code` on its contract settles it.
