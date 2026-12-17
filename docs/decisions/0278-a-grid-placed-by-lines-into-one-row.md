# 0278. A grid whose lines place its items in one row is a row

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-15 ("Yes, 16,500"). The owner has not read it. This
record was written before any code for it.

## What was wrong

PatternFly's switch is a grid of one stated column (`auto`) and columns of `1fr` after it.
Its label is placed in the second column by a line (`grid-column: 2`), and its toggle falls
into the first. Reversed, the label is placed at row 1, column 1, and the toggle, told only
its row, falls into the second column. Either way the two stand in one row. Core read
"an item that is placed by a line" and gave the grid no direction: the set was drawn with
no auto layout, the label over the toggle.

## Decision

**Where every item of a grid is placed by numbers of lines or not at all, spans one track,
and the grid's own placement puts them all in its first row (or first column, for a grid
that fills columns first), one to a track with none left empty, the grid is a row (or a
column) of its items in the order of their tracks** (`placed` in core's `code-look.ts`,
which `ranked` and `lane` ask). The placement is the one CSS gives: first the items placed
on both axes, then those placed on the other axis alone, then the rest in their order. A
name, a span of more than one track, `dense`, or an item in a second row stays can't compare.

An item with a size of its own in a track that shares out the room, last in the row, at the
start of its track (`normal` places such an item at the start), is as large as it says
(0159's `starts`, widened): the reversed switch's toggle.

Drawn, the switch's label was 35px wide in Figma where the contract said "hug": its width
turns from "fill" to "hug" in the loop over parts (0094), after the line that makes such a
text's height "hug" (0070) had read it as "fill", so its height stayed "fill" and Figma fixed
its width. That loop now says the same for a text whose width it turns (`wide`).

## What it costs

About twenty lines in `code-look.ts`, and two rows of the case table.
