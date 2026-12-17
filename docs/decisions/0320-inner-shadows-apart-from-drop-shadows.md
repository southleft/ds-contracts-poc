# 0320: Inner shadows apart from drop shadows

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Vibe's secondary Button has a 1px gray border, and its focus ring is two shadows: one outside (`0 0 0 3px`) and
one inside (`inset 0 0 0 1px`). A frame that does not clip draws no spread, so the plugin puts such shadows on a
rectangle of its own under the parts (0132), and 0317 set that rectangle inside the border only where it holds inner
shadows alone. With a drop shadow beside them it stood at the frame's edge, with the border in the inner shadow's spread,
and painted over the border: the set showed 2px of dark blue where the browser shows the gray border and 1px of blue
inside it. The facts agreed; the picture check said 12 of 216 variants looked different.

## The decision

Where a frame with a border has both kinds on the rectangle, the inner shadows go on a second rectangle, inside the
border as 0317 has it (its note says "inside"), and the drop shadows stay on the one at the edge, under it. Each is read
as before, and the two together are the frame's shadows. A set drawn before keeps one rectangle and reads as it did.
`shadesOf` in the plugin's `look.ts` gives both; everything that counted the one rectangle counts them.

## Costs

Some lines in the plugin and a test.
