# 0409: A gradient at a size of its own

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`a tick and a knob not drawn`. Designsystemet draws its check box's tick as two linear gradients, each a thin diagonal line, sized
`35% 35%` and `65% 65%` and placed in the content box, and its switch's knob as `radial-gradient(circle closest-side, ...)` sized to the
track's height and placed at its left or its right. A gradient that does not fill its box "is sized in a way Figma has no word for",
so both sets were drawn with no tick and no knob, and the pictures flagged every variant.

## The decision

Gradients that each show once (`no-repeat`), all sized in pixels or percent, each inside the box it is placed in, are each a box of its own
under what is in the element (`::picture`, as 0135 gives a picture, last layer first; `::picture.dsc-layer-n` where there are several),
filled by its gradient. A radial gradient to the closest side is said as the plain radial gradient that draws the same, its stops nearer by
the square root of two; a circle in a box that is not square gets a square box of its shorter side in the middle. A stop placed at a percent
and pixels (`calc(48% - 0.8px)`) is the percent of the gradient's line it comes to. Any other radial shape stays can't compare. Said by
the page in `render.ts` alone.
