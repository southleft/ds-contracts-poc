# 0165: an inner shadow starts inside the border

2026-12-13. Seen by the picture check (0162) on the first system's Button: its focus ring is 2 pixels
of blue in the browser and 1 in Figma, in 32 variants, with "0 differ".

## Why

In CSS a shadow marked `inset` starts at the inner edge of the border. In Figma an inner shadow
starts at the outer edge of the frame, and the border is drawn over it. So a ring made of a border
of 1px and `inset 0 0 0 1px` shows half of itself in Figma, and a thinner one is gone. Of the 17
systems drawn, most have a box with both.

## What is decided

1. Where a frame's border is as wide on all four sides, the plugin writes the spread of each inner
   shadow with the border's width added, and reads it with the width taken away. The contract and
   code say what they said.
2. Where only the border's width is written, the frame's inner shadows are written again with it.
   Else the border would change what the shadow says.
3. A border that is not as wide on all four sides keeps the reading there was: Figma has one spread
   for all sides. It is in the known limits.

## What it changes for a set that exists

A set drawn before has the smaller spread. It reads as a change in Figma, and it is a wrong one:
`dsc sync --prefer code` draws the shadow again.
