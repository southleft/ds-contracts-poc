# 0079: A rectangle is a box

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"). Not read by the owner yet.

## What was seen

A kit's Switch was made into a React component with no thumb. The thumb is a
rectangle with round corners, and only a frame or a text got a part: `"thumb" (it
is not a frame or a text)`. With no thumb the track had nothing in it, so where
the thumb stands (`justify-content`) could not be read back from a render either,
and was left by hand.

A rectangle has what a frame with nothing in it has: a size, a fill, a border,
corners, shadows, an opacity, a place. In code it is a box with nothing in it.

## Decision

1. The plugin reads a rectangle as a frame that has no auto layout and nothing in
   it, and says it is a shape. Its fill, border, corners, shadows, opacity, size
   and place are read as a frame's are.
2. A contract made from Figma gives it a part: a box. The component written from
   it has an empty element of that size and paint.
3. **The tool writes nothing to a shape.** Where a difference would be written to
   one, sync says `<part>: its layer in Figma is a shape, and the tool writes to
   frames and texts only. Change it in Figma by hand`, and writes the rest.
4. A rectangle with a blend mode stays without a part, as before: the look does
   not carry a blend mode, and without it the rectangle would lie over what is
   under it.

## Why not the others

- **Write to rectangles too.** Every write to a frame (layout, clipping, an
  outline, a mask) would need its answer for a layer that can hold nothing. A
  set a designer drew agrees with its contract on the day it is read, so the
  first need is reading.
- **Turn the rectangle into a frame.** That edits a designer's set in a run
  that was asked to read it.

## What it does not do

- An ellipse, a line, a vector, a group and an instance still get no part.
- A part the tool itself makes is a frame, as before: a rectangle is only ever
  one a designer drew.
