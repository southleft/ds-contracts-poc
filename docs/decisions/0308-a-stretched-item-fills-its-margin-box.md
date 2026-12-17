# 0308: A stretched item fills its margin box

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Evergreen's Alert has its icon in a box with `margin-top: -1px` in a row that stretches its items, and the icon stands at
the top of that box (`align-items: flex-start`). 0300 says a margin under zero on one side across a row as a margin box
that much shorter, with its item at the other end. That holds for an item with a height of its own. A stretched item has
none: it is as high as the row and a pixel more, and in the box it read "hug", 16px high at the box's far end. The set had
the icon beside the message, 21px below where the browser has it, beside the title. The pictures said so (0 of 4 the same);
the facts said 0 differ.

## The decision

Where the item stretches across the row, the box stretches it (`align-items: stretch`), and the item fills the box: what
is in it stands where code has it, a pixel lower. A pixel off beats a line off.

## Costs

One condition in the line for 0300 in `inBox` in `render.ts`, and a row of the case table.
