# 0405: Two items in one cell by a named line

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`a switch drawn twice as wide`. Equinor's switch is a grid of one cell, `grid: [input] 1fr / [input] 1fr`, and its input and its track
both take `grid-area: input`, one over the other. 0325 stands such items out of the layout where they are placed by line numbers, and
0353 where they name an area; a line's name was neither, so nothing moved, the grid read "an item that is placed by a line or a name",
and the set was drawn with the input and the track side by side: 149px wide against the browser's 102, the knob off its track.

## The decision

Where the items that share a cell leave one item in the flow, the others stand out of the layout as 0325 has it, whatever names their
lines; and in a grid of one column and one row the item left is told `grid-area: auto`, kept only where it stands where it stood
(`lineAreas` in the page of `render.ts`).
