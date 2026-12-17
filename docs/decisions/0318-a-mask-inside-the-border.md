# 0318: A mask inside the border

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

rsuite's ghost Button has a 1px border and `overflow: hidden`. Its focus ring, an `::after`, is placed 1px out
(`inset: calc(-1 * var(--rs-btn-ghost-border-width))`), over the border. CSS clips to the padding box, inside the border,
so the browser shows the blue border and then 1px of the ring's black. The frame clips with a mask, as it has an outline
(the focus outline), and the plugin made the mask the frame's size: the whole 2px of black showed over the blue. The
facts agreed, as the place and the clipping are each carried; the picture check said 6 of 120 variants looked different.

## The decision

The rectangle the plugin clips a frame with stands inside the frame's border, each corner smaller by the wider of the two
borders beside it, as CSS clips (`fitMask` in the plugin's `look.ts`). What is in the layout lies inside the border
anyway; only what stands over the border is cut off now, as in the browser.

A frame that clips with Figma's own "Clip content" is cut at its outer edge, and nothing makes it cut inside its border.
What stands over such a frame's border is shown in Figma and not in code; the picture check names it as looking
different. It is in the known limits.

## Costs

A few lines in `fitMask`, a test in the plugin, and a line under the known limits.
