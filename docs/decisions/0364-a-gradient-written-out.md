# 0364: A gradient written out

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`a repeating gradient`. Gravity UI's loading button is striped: a `repeating-linear-gradient` at -45deg, two colors 4px each, on a
background 150% as wide as the button and moved along it as it runs. The tool read no repeated gradient, said so under "Can't
compare", and the set had a plain button in all 24 loading variants. Figma has no repeated gradient.

## The decision

A gradient repeated along a line at an angle in degrees, over a box of known size, is written out as one that is not: its stops again
for each length of the repeat that crosses the box, at the places the box's own line has them. The background it is drawn on may be
larger than the box and moved, in pixels or percent, where it still covers the whole box: the stripes the box shows are the same
stripes, moved along the line. Said in `unrolled` in `code-look.ts`, called from `gradients`.

Not where the repeat would take more than 200 stops' worth of lengths across the box, nor where a stop between the first and the last
has no place: those stay can't compare. A moving background is read where its animation ends (0264), as any other.
