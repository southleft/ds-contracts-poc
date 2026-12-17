# 0359: A relative shift is a shift

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`relative shift across a row`. LeafyGreen's banner moves its icon down 2px with `position: relative; top: 2px`, at the start of its
row. 0277 reads a shift across a row as more margin, but only a translate: a relative position moves an element the same way and
takes no room either. It was named under "Not carried", the set had the icon 2px higher, and the picture check flagged all eight
variants.

## The decision

A shift by `position: relative` across the row (its resolved `top` in a row, `left` in a column) counts as 0277's translate does, added to one where both are given.
Where it is read as margin, the element keeps its position, which may hold what is in it, and loses the offsets. Said in `nudged`
in `render.ts`.

One along the row stays 0138's, which places such an item out of the layout (0341's knob).

## What it costs

A few lines. A row whose items 0277 reads now also takes relative shifts: a set that showed such an item unmoved changes.
