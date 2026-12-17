# 0325: Items that share a cell

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Atlassian's Checkbox is a grid of two columns: the hidden input and the drawing of the box are both placed by lines in
the first cell, the label in the second. 0321 tells such a grid its named areas only where no two items share a cell,
so the grid had no direction: the set had no auto layout, its box lay over the label, and 200 values differed.

## The decision

Where items of a grid placed by lines take the same cells, the first of them with a size of its own in pixels (else the
first) stays, and each of the others stands out of
the layout where the browser laid it out, and the grid takes a position where it has none; the rest are told their
areas as 0321 has it. Only where nothing in the grid is out of the layout already (a position given to the grid would
move it). Said by the page in `lineAreas` in `render.ts`; where 0148 and 0280 do not read the areas, everything is put
back.

## Costs

Some lines in the page, one reading of a `min-content` track in core (`min` in `tracks`: the item's own size where it has
one, else can't compare), and a row of the case table.
