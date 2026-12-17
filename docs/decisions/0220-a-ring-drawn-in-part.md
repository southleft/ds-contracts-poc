# 0220. A ring drawn in part

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word that coverage is to be total
- **Status:** decided

## What is wrong

`circle-drawn-in-part`. A spinner is a circle whose line is drawn in part: one dash, and an
offset that says where it starts. Figma reads the dash and not the offset, and a dash as long
as the circle is the whole circle: the sets of the second system's two loading components had a
closed ring where the component shows an arc. Nothing said so.

## What was decided

A circle with no fill whose dashes leave one stretch of it drawn is given in the markup as that
stretch: a path with one arc, from where it starts to where it ends, with the circle's own line,
and no dash. A circle whose dashes show more than one stretch keeps its dashes, and an offset
there is named under "Not carried".

A drawing that a contract has already changes by this: it comes as a conflict, settled with
`--prefer code`, and the set's drawing is made again.
