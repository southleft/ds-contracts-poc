# 0366: Hung on every side

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`an item hung on all four sides`. Instructure UI's alert has a colored strip as the first item of its row, 40px wide, stretched, with
a margin of -1px on every side: it covers a pixel of the alert's border all around. 0322 hangs an item out of 0141's box where its
margins across the row are under zero, but only where it has none along the row. Here it has, so the strip stood in the box, read
can't compare for its height ("laid out at 46px in a room of 44px"), and the set drew it hugging its icon: a short block in the
corner of all eight alerts. Seven of eight pictures said so.

## The decision

0322 holds also where the item's margins along the row are not zero, where the items are spaced evenly: the box takes those as its own
margins already (`stays` in `held`), and the item in it is given none along the row, so they count once. Among items spaced unevenly
it stays as it was. Said in `held` and `inBox` in `render.ts`.

A hung item whose size along the row is its `flex-basis` (InstUI's `flex: 0 0 2.5rem`) has no width once out of the flow: it is given the
width it was laid out at.
