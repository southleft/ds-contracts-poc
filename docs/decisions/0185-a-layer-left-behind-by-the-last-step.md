# 0185. A layer out of the layout is put back after the last step of a write

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`left behind`. A write ends by letting every layer that fills hug for a moment, so that each frame
takes the size of what is in it, and then fill again. The frame is a pixel higher in between. A layer
that is out of the layout and hidden does not follow it back in Figma: the area around a small button
that takes a press, hidden at the other size, stood 2.24px from the top and 1.24px from the bottom
after a write that did not name it. Held to the middle and not standing there, it read `can't
compare` in 64 variants from then on (seen on 2026-12-13 in a set of the beta file).

## What was decided

Where every layer that is out of the layout stands is noted before that step, and one that stands
elsewhere after it is put back. One that did not move is not written to.
