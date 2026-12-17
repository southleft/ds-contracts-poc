# 0327: A drawing with no view box

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Spectrum's check box shows one of two drawings in the same place, a tick or a dash, each an `svg` with no `viewBox` and
no size of its own: the stylesheet sizes it. The reader gives a drawing's markup the size it is laid out at, and a
drawing that changes from one option to another has the field `drawing` (0139), which is the markup without that size
(`shapesOf`). The dash was then an `svg` with neither: no size and no frame for its shapes. The plugin could not make a
layer of it, the draw stopped at the first variant that needed it, and 9 of 12 variants stayed gray placeholders.

## The decision

Where an `svg` has no `viewBox`, the reader writes `viewBox="0 0 w h"` with the size it is laid out at, beside that size
(`svgOf` in `render.ts`). With no `viewBox` a drawing's units are its pixels, so the two draw the same; the markup now
holds its frame whatever is taken off it. A drawing is held against another without such a view box (`sameShapes` in core's
`look.ts`): one that only says the drawing's own size draws as none does, so a contract made before, with no view box, does
not move. Salt's spinner has none, and its Button read 150 values different before that.

## Costs

Two lines in the page and in core, and a row of the case table.
