# 0356: Larger than its track

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`larger than its track`. LeafyGreen's check box label is a grid of a 14px column and the words, with an 8px gap; the box in the first
column is 14px with a 2px border, 18px across, and stands out of its column by 4px. A grid reads as a row only where each item
fills its track or, the last, stands at its start; an item with a size of its own in a track of pixels read can't compare, and
the set drew the label against the box.

## The decision

An item with a size of its own in pixels, in a track of pixels, that nothing places anywhere but the start of its cell, is that
size in the row or the column: the room after it to the next item is what the browser leaves, as for any row. Said in `lane` in
core's `code-look.ts`.

## What it costs

A condition. Room that a larger item leaves under nothing is read as the gap the items stand at.
