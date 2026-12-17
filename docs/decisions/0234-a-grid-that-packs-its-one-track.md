# 0234. A grid that packs its one track

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`display: grid; place-content: center` is one of the shortest ways to put one thing in the middle of a box,
and a check box's tick is often put there that way. The grid's one column is then as wide as the tick and not
as wide as the box, and the reader had no word for that: the box's direction read can't compare, the frame in
Figma got no alignment, and the tick stood in the box's corner, 1.5px too high and too far left. The report had
"0 differ", and the pictures let 1.5px pass. Found by looking, in a walk of the beta guide from an empty
project.

## What was decided

Where a grid's one track across is as large as what is in it, and the box packs it to the start, the middle or
the end (`justify-content`, `align-content`), the grid reads as a row or a column whose items stand there:

- with one item, always: the track is the item;
- with several, where each item stands in the track the way the track stands in the box. Then each item
  stands there in the box too.

Such an item is as large as what is in it, also where the grid would stretch it: the track is no larger.

A box that states it is as wide as what is in it (`fit-content`) stays as 0111 has it: its one column is the
box, and nothing is left to pack. Without that the seventh system's Badge, whose words are cut off in such a
box, differed in 105 values; only the status run over the beta folders showed it.

## What it does not do

Several items that the grid stretches to the widest of them, in a track that is packed to the middle, still
read can't compare, with the reason as before. Figma has no frame for that without one more box.
