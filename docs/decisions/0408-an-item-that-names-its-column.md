# 0408: An item that names its column

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`a check box and a switch with no auto layout`. Designsystemet lays its check box and its switch out as a grid of one row of areas,
`"input content"` (or `"content input"` for a label first), with the input at `grid-column: input; grid-row: 1` and the label at
`grid-column: content`, its row left to the grid. 0142 reads named areas only where an item names its area on both axes, and 0278 reads
lines only as numbers, so the grid read "named areas, or an item that is placed by a line or a name", and both sets were drawn with no
auto layout, the label over the box.

## The decision

In a grid whose areas are one row, each name once, a line that names an area is that area's column, and its row is the first
(`areaOf` in `placing` in `code-look.ts`). The grid's own placement then puts the items as 0278 does, in the order of the areas.
