# 0316: A drawing in plain colors

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

rsuite's loading Button draws its spinner's arc as a ring in `::after` (0295, 0311), in a color the stylesheet works out
in linear light. The reader's page wrote the color into the drawing's markup as the browser gives it,
`stroke="color(srgb-linear 1 1 1)"`. Figma's SVG import does not read that form and drew the arc black on the primary
button, where the browser's is white. 0314 taught core to read the form; markup goes to Figma as it is written.

## The decision

A color the browser gives in a space other than sRGB (`color(…)` but `color(srgb …)`, `lab(…)`, `lch(…)`) is written into
a drawing's markup as the red, green and blue it shows, read from one pixel the page paints with it. `color(srgb …)`,
`oklab(…)` and `oklch(…)` stay as they are: two systems' sets drew them right (Blueprint's Button, Canvas Kit's
Checkbox), and changed they moved those contracts for nothing, and lost some of a faint color's precision. Under full opacity
`fill` and `stroke` get `fill-opacity` and `stroke-opacity` beside them, where the shape has none. It is done once for
every drawing the page makes, from an SVG element or as a cut (`inked` in `render.ts`).

## Costs

A few lines in the page, and a row of the case table.
