# 0319: A spinner halfway through its turn

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Vibe's loading Button has a spinner: a circle whose dashes an animation changes, from one pixel to most of the ring and
round again, forever. The reader reads an animation where it ends (0264): one that does not fill forwards rests where it
would without it. This circle has no dashes without its animation, so it was read as a whole ring, and the set showed an
"O" in every loading variant, where a browser never shows a whole ring. The picture check took the browser's picture with
the same rule, so it agreed, and the report said nothing: a wrong set that looked right.

## The decision

A line whose dashes an animation changes, where that animation does not fill forwards, is read with the dashes of the
animation's frame nearest its middle (`MIDWAY` in `render.ts`, run on the page before it is read or pictured, so both
see it). At its middle a spinner of dashes is at its widest stretch; at its start and end it is at its least, often one
pixel. Only the dashes are taken from the frame: a turn or an opacity keeps reading as 0264 has it.

## Costs

A few lines in the reader's page and a row of the case table.
