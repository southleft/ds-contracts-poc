# 0322: An item that hangs out of its row

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Atlassian's section message puts its icon in a row that stretches its items, with a margin of -2px above and below
(`margin-block: -2px`). The browser makes the icon's box 4px taller than the row and starts it 2px above the row's
top. The reader's margin box (0141) took the row's height and stretched the item inside it, so the icon stood at
the row's top: 2px too low, in every variant. Nothing in the report named the margin. The picture check said 4 of 5
variants looked different.

## The decision

Where an item of a row is stretched, or stands at the start with two margins that are not the same, and has a margin
under zero on both sides across the row,
the margin box is as high as the room the row gives it. The item stands out of the layout in that box,
at its top margin, and a stretched item is held to both sides at its margins: Figma's STRETCH, with the item as much
taller than the box. The box has a position, so the sides place the item. Only where the item has no margin along
the row. Said by the page in `inBox` in `render.ts`, nowhere else. One below zero on one side stays as 0300 has it,
and an item that is not stretched, with the same margin on both sides, stands in the middle of a shorter box as before.

## Costs

Some lines in the page and a row of the case table.
