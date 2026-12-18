# 0392: The box keeps the order

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`a label on the wrong side`. Kaizen's switch puts its label before the track with `order: -1` where `labelPosition` is `start`. The label has a
margin on one side only, so the reader stands it in a box of its own (0141), and that box had no order: in the reader's row it stood after the
track, and the set drew every label after it.

## The decision

The box the reader makes around an item takes the item's `order` (`inBox` in `render.ts`), so `stacking` ranks the box where the item stands.
