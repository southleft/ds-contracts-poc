# 0365: A drawing inside a drawing

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`an inner svg with no size`. Gravity UI's alert icon is an `svg` of 18 by 18 holding another `svg` with a view of 16 by 16 and no width
or height. In a browser such an `svg` is as large as the one around it, its 16 units drawn over 18 pixels. Figma's import gives it the
size of its view: the set's icons were 2px smaller and stood a pixel higher, in all five alerts. One of the five pictures said so.

## The decision

In a drawing's markup, an `svg` inside the drawing that states no width or height is given the one the browser resolves for it, in
the units of the `svg` around it. Said in `svgOf` in `render.ts`, before the markup is written. Its view and everything in it stay as
they are.
