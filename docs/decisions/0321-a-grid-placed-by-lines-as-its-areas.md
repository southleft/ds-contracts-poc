# 0321: A grid placed by lines, read as its areas

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Vibe's AttentionBox is a grid of two columns (`auto 1fr`) whose items are placed by line numbers: the icon in the first
row and column, the title beside it, and the text in the second row from the second column on. The reader knows a grid
of named areas that are rows (0148) or a first area beside rows of the rest (0280), and a grid placed by lines into one
row (0278). This one is none of those, so its direction read can't compare, the set stood the title and the text in one
row with the title cut to "Tit…", and the picture check said 0 of 4 variants looked the same.

## The decision

A grid whose every item is placed by line numbers, each in one row and in cells no other item has, is read as the named
areas those placements make, where those are what 0148 or 0280 reads (`lineAreas` in the page of `render.ts`). The page
writes the areas on the grid and their names on the items, which lays it out the same, before anything is read; where
the areas are neither, it takes them away again, and the grid reads as before (0278 among it). Like 0148 it is asked for
a new contract or one with such a box.

## Costs

A function in the reader's page and a row of the case table.
