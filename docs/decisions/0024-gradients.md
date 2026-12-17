# 0024. Gradients

Date: 2026-12-06. Decided by the agent, under the owner's word of that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

This is the first half of the piece on backgrounds; the owner's coordinator asked for it
to be split from pictures, which need a file's bytes to travel. A box whose background is
a gradient read `can't compare` for its color, and nothing of the gradient was drawn.

This widens [0001](0001-vocabulary-v1.md), where a background is one color.

## Decision

**A box carries one more field, `background-image`: `none`, or its gradients along a
line, the top one first.**

```json
"background-image": "linear-gradient(160deg, #ffffff/16% 0%, transparent 100%)"
```

- **One gradient** is `linear-gradient(<angle>deg, <color> <place>%, ...)`: the angle
  as CSS counts it (0 is up, 90 is to the right, from 0 to below 360), and two or more
  colors, each with its place from 0 to 100 percent of the line. Several are joined by
  `, `.
- **A color with no opacity at all** is `transparent`, as everywhere in a contract. A
  browser fades to it without changing the hue. Figma would fade through black, so the
  plugin gives such a color the hue of its neighbor, and where its two neighbors differ,
  one of each at the same place. It reads back as one `transparent`.
- **Never a token.** A color in a gradient that comes from a token is carried as the
  color, as in a shadow ([0007](0007-shadows.md)).
- **`background-color` is read beside it**, where it read `can't compare` before. The
  gradients lie over the color.
- **At rest** it is `none`, which a contract leaves unsaid
  ([0019](0019-shorter-contracts.md)).

**In code** the browser's own text is read: an angle in degrees, or one of the four
sides (`to right` is `90deg`), or none, which is `180deg`. A color with no place stands
evenly between its neighbors, the first at 0% and the last at 100%, and a place before
the one ahead of it is moved up to it, as CSS has it.

**In Figma** each gradient is a linear gradient fill, over the solid fill, the last one
on top where CSS has the first on top. CSS runs the line through the middle of the box,
as long as the box is across that angle. Figma places a gradient in the frame's own
square, from 0 to 1 each way. So the same angle is another fill on a frame of another
size, and the plugin works the fill out from the angle and the frame's size, and the
angle back from them when it reads.

- **When a frame's size changes**, the plugin fits its gradients again: once at the end
  of everything it writes to a set, for the gradients it wrote and for the ones that
  stood there before. A frame can change its size without its look being written, when
  its words change.
- A gradient a designer drew that does not run through the middle of the frame from edge
  to edge has no angle CSS could say, and reads `can't compare`.

Tried against Figma on 2026-12-06, before this record: a gradient at 135 degrees on a
box 259 by 70 looked as the browser's does and read back as 135 degrees; two gradients
on one box read back in their order; and after the box grew to 514 wide with its words,
the gradient still read 135 degrees.

## Outside the decision

Reads `can't compare`, with the reason:

- **Any other background**: a gradient around a point or around a center (`radial-`,
  `conic-`), a repeating one, a picture (`url(...)`, the next record).
- **A direction that is a corner** (`to top right`): its angle depends on the size of
  the box. And an angle in another unit than degrees.
- **A color whose place is not a percent** (pixels, two places for one color), or one
  outside 0 to 100.
- **In Figma**: a fill that is not a solid color or such a gradient; a solid fill over
  another fill.

Not read, and listed under "Known limits":

- **`background-size`, `background-position`, `background-repeat`, `background-clip`.** A
  gradient is taken to cover the whole box once. In CSS it covers the box inside its
  border, and starts again under the border.
- **Two colors of different opacity, neither of them none.** A browser and Figma mix
  them differently on the way from one to the other.
- **A frame a designer resizes in Figma's own panels** keeps its fill, so a gradient
  that is not straight up, down or sideways then stands at another angle, and reads as
  changed.

## Changing it

A new numbered record in this folder.
