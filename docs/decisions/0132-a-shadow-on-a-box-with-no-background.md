# 0132: A shadow on a box with no background is drawn on a rectangle of its own

Date: 2026-12-13. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the ninth real system. Not read by the owner yet.

## What was seen

The ninth system's Card is a `button` at its default, with
`background: none` and a soft shadow (`0px 1px 3px` at 30%). A browser draws
that shadow around the box whatever is in it. Figma draws a frame's drop
shadow from what the frame shows: with no fill it is the shadow of the layers
in the frame, and around the box there is none. The set had the card's words
and no card, with "0 differ": the contract, code and Figma all said the same
shadow, and Figma did not show it.

The agent had counted that set as right, from a picture on Figma's gray
beside a browser's white page. It was found on a second look, after the set
was drawn again for another reason.

## Decision

The plugin already draws a frame's shadows on a rectangle of their own where
one has a spread and the frame does not clip
([0007](0007-shadows.md), and the design under "Figma's side"): under
everything else in the frame, out of its layout, held to all four edges, with
the frame's corners and a color at 1%, which is enough for Figma to draw the
shadows in full and nothing under the rectangle.

The same rectangle is used where the frame does not clip, has a drop shadow
that shows, and has no fill that shows. Nothing else changes: it is read as
the frame's shadows, it is no part, and it goes when the shadows go back to
the frame.

It is decided when shadows are written, and when a write changes how the
frame clips, as before. A write that names neither touches no effect.

## What it does not do

- A frame that clips and has no fill still shows no shadow around it: a
  rectangle inside it is cut off with the rest. It is in the known limits.
- An inner shadow on a box with no background is left on the frame, as it
  was. What Figma shows for it was not looked at.
- A set drawn before has its shadows on the frame. Nothing reads another
  value, so status says nothing; the set gets the rectangle when its shadows
  are written again (removed through the plugin and drawn again).

## Tests

A case in `packages/plugin/test`: a frame with no fill gets the rectangle,
one with a fill keeps its shadows, and both read the same shadow back.
The ninth system's Card, drawn again and looked at beside the browser.
