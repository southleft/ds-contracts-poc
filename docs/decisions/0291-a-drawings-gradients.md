# 0291. A drawing's gradients and its ids

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

Salt's spinner draws its second half circle with a gradient in its `defs`, the first drawing
with one in any system read. Two things went wrong in its markup. The gradient's stops take
their color from a class, and the markup has no classes: they were black. And the gradient's
id is made by React for each mount (`_r_3q_-1`), so the markup of the same drawing was another
in every combination: a drawing for each, where there is one.

## Decision

**In a drawing's markup the stops of a gradient have the color and the opacity their styles
give them, and every id is the drawing's own, by its place (`dsc-1`, `dsc-2`, …), with every
reference to it** (`url(#…)`, `href`) (`svgOf` in the page of `render.ts`). The same drawing
is then the same markup in every mount.

## What it costs

A few lines in the page and a row of the case table.
