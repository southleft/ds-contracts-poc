# 0399: An area at either end

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`a callout with no auto layout`. Hopper's callout is a grid of areas `"icon heading dismiss" "icon content dismiss" "icon button dismiss"`:
an icon down the first column, a close button down the last, and the words stacked between. 0280 reads a grid whose first column is one
area beside rows of areas, but only with nothing under that area and nothing after the rows. Here neither held, the grid read as no row and
no column, and the set was drawn with no auto layout: 136 values differed after its first draw.

## The decision

`besides` in `render.ts` takes a first column whose area is in the first row and in none or all of the rows under it, and also a last column
whose one area is in every row. Such a grid is a row of the first area, a box of the rest, and the last area where there is one, with the
grid's first and last tracks and `1fr` between.

The case table's row M148c, a mark down the first column of two rows, read can't compare since 0148: it is now this row too.
