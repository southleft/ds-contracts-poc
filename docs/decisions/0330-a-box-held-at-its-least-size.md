# 0330: A box held at its least size

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

0094 reads a part that fills a box that hugs as "hug" where that part is what makes the box so large: in Figma a frame that
hugs is as large as its other layers, and the one that fills is given that. Spectrum's inline alert hugs (`inline-block`)
and has a least width of 240px, more than its words need. Its heading fills a column of `1fr` beside its icon. The
heading was taken for what made the alert that wide and read "hug", so Figma drew the icon right after the title, where
the browser has it at the end of the row. The facts agreed; the pictures did not (0 of 5).

## The decision

A box that hugs and is laid out at its least width or height (`min-width` or `min-height` in pixels) is not one whose
parts make its size along that side (`least` beside `loose` in `code-look.ts`). What fills it, and what fills that, keeps
"fill". Figma does the same with a frame that hugs and has a least size: a layer that fills it is given the room.

## Costs

Two lines in core and a row of the case table.
