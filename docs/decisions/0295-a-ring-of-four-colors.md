# 0295. A ring of four colors

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

Elastic's EUI draws its loading spinner as an empty round box with a border whose sides have other
colors: three quarters pale and one dark, turned by an animation. A browser joins two sides of other
colors in a diagonal; Figma draws each side to the corner, so the reader said the border can't
compare (1,620 values in the Button), and the 162 loading variants were drawn with no spinner. The
report named it, and the picture check said they differ. A spinner made this way is common.

## Decision

**An element with nothing in it, as wide as high, round (every corner at least half its size), with
a solid border of one width on every side and no padding or picture, whose sides are not all one
color, is a drawing** (0230; `cutOf` in `render.ts`, `data-cut="ring"`): its background as a circle,
and each side as the quarter arc a browser gives it, from one diagonal to the next, in that side's
color and width. A side with no color is left out. The part's own border is then none, and its size
is the size it is laid out at, as for the browser's own check box (0276). Read where cuts are read:
for a new contract, or one whose markup has `data-cut`.

## What it costs

Some ten lines in the page and a row of the case table.
