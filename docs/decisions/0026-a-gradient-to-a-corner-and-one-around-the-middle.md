# 0026. A gradient to a corner, and one around the middle

Date: 2026-12-06. Decided by the agent, under the owner's word of that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

The owner's coordinator asked for the two gradients [0024](0024-gradients.md) left named
that real CSS uses most: a line that runs to a corner (`to bottom right`), then the plain
gradient around the middle of the box. Both read `can't compare` for the whole background,
and nothing of them was drawn.

This widens [0024](0024-gradients.md).

## Decision

**`background-image` takes two more forms.**

```json
"background-image": "linear-gradient(to bottom right, #ffffff/40% 0%, transparent 100%)"
"background-image": "radial-gradient(#ffffff/60% 0%, transparent 100%)"
```

### A line to a corner

- **The word is carried, not an angle.** In place of `<angle>deg` a gradient may say
  `to top right`, `to bottom right`, `to bottom left` or `to top left`. CSS turns the
  line so that the color half way lies on the line through the two other corners, so the
  angle is another one for every size of box. An angle in the contract would be true for
  one size only.
- **In code** the browser's own text is read. A browser names the side first
  (`to right bottom`); the contract names the corner as people do.
- **In Figma** the plugin works the angle out from the word and the frame's size, where
  it already fits a gradient to the frame. The fill it comes to is the same for every
  size: Figma stretches a fill with its frame, and a line from corner to corner stays one
  when it is stretched. So this gradient stays right when the frame's size changes, also
  when a designer changes it.
- **A frame with such a gradient carries a note**, `dsc-grade`: the backgrounds the tool
  wrote. The plugin reads a gradient as a corner only where the note says the tool wrote
  that corner there and the fill still runs to it. Anything else reads as an angle in
  degrees, as before.

Why a note. A fill that runs from corner to corner is also what `135deg` comes to on a
square box. The other choices were:

1. *Read every fill that runs to a corner as the word.* Then `135deg` on a square box
   reads as `to bottom right` in Figma and differs from the contract after every sync.
2. *Have code say the word where its angle comes to a corner on the box as laid out.* The
   two sides lay text out a fraction of a pixel apart, so a box can be square on one side
   and not on the other, and the same difference comes back.
3. *The note.* What the tool wrote is known, not guessed. The cost is that a gradient a
   designer draws from corner to corner reads as an angle in degrees, true for the size
   the frame has, as it did before this record.

### Around the middle

- **`radial-gradient(<color> <place>%, ...)`**, with nothing before the first color: the
  gradient CSS draws when nothing more is said. It is an ellipse of the box's shape,
  around the middle, with the last color at the corners.
- **In code** the browser's own text is read. A browser drops what says the same
  (`ellipse`, `farthest-corner`, `at center`), so those read as the plain form.
- **In Figma** it is a radial gradient fill around the middle of the frame that reaches
  0.7071 of the frame's width and height (half the square root of two), which is where
  the corners are. It is the same fill at every size, so nothing is fitted again. It reads
  back however the fill is turned, as long as it is around the middle and reaches that
  far both ways.
- Colors, places and `transparent` are as in [0024](0024-gradients.md).

Tried against Figma on 2026-12-06, before this record, by hand in the loop's copy:
`to bottom right` in three colors on the primary Button (83 by 26, 91 by 38 and 107 by
50), `to top left` on the Badge, and a gradient around the middle in three colors on the
Toast. Next to the browser each looked the same: the middle color of the Button's ran
from its top right corner to its bottom left one at all three sizes, and the Toast's last
color stood in its four corners. All of them read back as written: `dsc status` said 0
differ.

## Outside the decision

Reads `can't compare`, with the reason:

- **A gradient around the middle that says more**: a circle, a size (`closest-side`,
  lengths), a place (`at top left`). On a box that is not square a circle is not the
  ellipse, and the others move or resize it.
- **A gradient around a center** (`conic-`), and a repeating one.
- **In Figma**: a radial fill that is not around the middle or does not reach the
  corners. Figma's own new radial fill reaches the sides, which is `closest-side` in CSS.
  An angular or diamond fill.

Not read, and listed under "Known limits":

- What [0024](0024-gradients.md) lists holds for both forms: `background-size` and the
  like, and two colors of different opacity.
- **A gradient a designer draws from corner to corner** reads as an angle in degrees.
  Code then gets that angle as a line to do by hand, and the two are the same picture
  only at that size.

## Changing it

A new numbered record in this folder.
