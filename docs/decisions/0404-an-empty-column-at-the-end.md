# 0404: An empty column at the end

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`a banner with no auto layout`. Equinor's banner is a grid of `min-content 1fr auto` columns for its icon, its message and its
actions. Without actions the last column has no item and takes no room. 0355 leaves such a column out only in a grid of named areas, so
this one read "its grid has a track with no item in it", and the set was drawn with no auto layout: the words against the icon, at the top.
The pictures flagged all six variants; the facts said "0 differ".

## The decision

In a grid whose items are placed in order, columns after the last item are left out where each is as large as what is in it, the grid has
no gap between columns, and a column with an item takes the room that is left (`tail` beside `spare` in `lane` in `code-look.ts`).
