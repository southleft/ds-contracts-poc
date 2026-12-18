# 0363: A line its drawing fills

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`a block whose line is one drawing`. Gravity UI's alert is a row on its baseline: a box with its icon and no words, and a column with
the title and the message. 0360 reads such a row with each item where the browser put it, but not where an item is a block holding a
line: Ring UI's check box stands 2.31px down in its line, which is 0218's to say. Gravity's icon box is such a block, and its drawing
is the whole line, 18px in a line 18px high. Left to Figma's baseline, the set had its words 2px lower, its icon higher, and the alert
3px taller, in every variant with an icon.

## The decision

A block whose line holds what fills it, top to bottom (each item of the line stands at the block's top and is as high as it), is no
block holding a line for 0360: the row is read with each item where the browser put it. Said beside `based` in `roomsOf` in
`render.ts`. A line whose item stands lower in it, as Ring's check box does, stays 0218's.

The icon box's own shift (`position: relative`, one pixel up) is in where the browser put it, so the set has it; the report still names
the shift under "Not carried", as it did before, which says more than is so.
