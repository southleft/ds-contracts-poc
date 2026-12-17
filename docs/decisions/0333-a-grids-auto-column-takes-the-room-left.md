# 0333: A grid's auto column takes the room that is left

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Cloudscape's alert lays its icon and its message out as a grid of `min-content auto`. Two readings failed. The icon's
column, `min-content`, was read only where its item has a size of its own (0325), and the icon's box has none: the grid
had no direction. The message's column, `auto`, was read as as large as what is in it, so the two columns "share the
room that is left". The set's row then gave both boxes half the room, and the message stood in the middle of the card,
with "0 differ" and a picture check that flagged it.

## The decision

- A `min-content` track is as large as what is in it also where its item has no words anywhere in it: with nothing to
  break, its least size is its whole size (`unworded` in `lane`).
- In a row whose tracks nothing packs (`justify-content` `normal` or `stretch`, no `fit-content` width), where every
  stated column is pixels, `min-content` or `auto`, and one is `auto`, that track takes the room that is left: a grid
  stretches its auto tracks (`free` in `lane`). Grids placed by areas or lines are left as they were.

## Costs

A few lines in `lane` and a row of the case table (M333).
