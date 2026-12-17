# 0290. A shape sized by its styles, and an arc with a path length

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

Salt's spinner is a drawing of two circles with no `r` in their markup: the stylesheet gives
them `r: 5px`. Each has `pathLength="100"` and a dash of half its length, moved by an offset,
so each shows half a circle. The reader said the drawing's styles change a shape beyond its
paint (`r`), which its markup does not carry: 825 values of the Button could not be compared,
and its 75 loading variants were drawn with no spinner. The report named it; the picture check
said they look different.

## Decision

**Where a shape's styles give it a place or a size (`cx`, `cy`, `r`, `rx`, `ry`, `x`, `y`,
`width`, `height`) other than its markup's, the markup takes what the styles give** (`svgOf` in
the page of `render.ts`): written on the shape, it is what the browser draws. Only a value in
pixels or in percent; anything else is still said as a change beyond the paint.

**A circle with a path length whose dashes show one stretch is that stretch, as one without
(0220)**: its dashes and its offset are counted in the path length, so they are scaled to the
circle's own length first.

## What it costs

A few lines in the page and a row of the case table.
