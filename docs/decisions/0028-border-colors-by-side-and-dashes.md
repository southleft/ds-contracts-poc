# 0028. Border colors by side, and dashes

Date: 2026-12-06. Decided by the agent, under the owner's word of that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

A border whose sides differ in color read `can't compare` ("its border sides differ in
color"), and nothing of it was drawn: an accent on one side, a tab with a line under it
and three sides with no color. A border that is dashed or dotted read `can't compare`
for its widths ("its border is not solid"). Figma has one stroke for all four sides of a
frame.

This widens [0001](0001-vocabulary-v1.md) and [0006](0006-border-sides-and-corners.md).

## Decision

**A box carries five more fields.**

```json
"border-color": "{color-info-border}",
"border-left-color": "{color-info-fg}",
"border-style": "dashed"
```

### A color for one side

- **`border-top-color`, `border-right-color`, `border-bottom-color`,
  `border-left-color`**: `auto`, a color, or a token. `auto` is the color of the border,
  `border-color`, and is the resting value, which a contract leaves unsaid
  ([0019](0019-shorter-contracts.md)).
- **`border-color` is the color most of the sides that have a line have**, the first
  such color on a tie, counting from the top and going around to the right. Every other
  side with a line says its own. A side with no line reads `auto`. Both readers follow
  this, so the two sides of a contract say the same border the same way.
- **In Figma** a border of one color is one solid stroke, as before. Where sides differ,
  the stroke is one gradient with hard steps: in bands from top to bottom where left and
  right have one color (the top side's color as deep as the top side is wide, then the
  color of left and right, then the bottom side's), or from left to right where top and
  bottom have one color. The bands are fitted to the frame's size and the sides' widths
  at the end of everything the plugin writes to a set, as gradients are
  ([0024](0024-gradients.md)).
- **A token is kept.** A step of the gradient is bound to the variable, so the side
  follows it.
- **Reading it back**, the plugin takes a stroke that is such a gradient (straight down
  or straight across, in two or three bands with hard steps) as sides: the first band is
  the top or the left, the last the bottom or the right, and of two bands the thinner
  one is the side. It does not ask that the bands still fit the frame, so a frame that
  was resized reads the same colors, and is fitted again the next time the plugin writes
  to its set.

### Dashes

- **`border-style`**: `solid`, `dashed` or `dotted`. `solid` is the resting value. All
  sides that have a line have one style.
- **In Figma** it is the stroke's dashes, in the lengths the reader's browser draws: for
  a border narrower than 3 pixels a dash three times its width and a space twice its
  width, for a wider one a dash twice its width and a space of its width. Dots are a
  dash and a space of the border's width each.
- **Reading it back**, no dashes is `solid`, and exactly those lengths for the frame's
  border width are `dashed` or `dotted`. Any other dashes read `can't compare`: CSS has
  no word for them.

Tried against Figma on 2026-12-06, before this record, with frames the plugin drew for
the look and removed again:

- A stroke in bands with a width for each side: a blue bottom 3 wide under gray sides 1
  wide, a red left 4 wide, three bands, and three sides with no color over a blue
  bottom. Next to the browser each looked the same, on square corners.
- A step of such a gradient took a color variable and read back bound to it.
- Dashes of 3 and 2 on a border 1 wide, and of 6 and 3 on one 3 wide, looked as the
  browser's do.
- Round ends for dots did not work: on a stroke that is inside the frame, Figma draws
  the dots twice as wide and cuts them in half, so they touch. Square dots of the
  border's width looked as the browser's do at 1 and 2 pixels.

## Outside the decision

Reads `can't compare`, with the reason:

- **A border whose left and right differ in color and whose top and bottom do too.** One
  gradient cannot draw it. A contract that says so by hand is not written to Figma, and
  the reason is given under "Needs attention".
- **Any other style**: `double`, `groove`, `ridge`, `inset`, `outset`. Sides whose
  styles differ.
- **A dashed or dotted border whose sides differ in width.** Figma has one length of
  dash for the frame.
- **A dashed or dotted outline.** An outline is still solid or nothing
  ([0011](0011-outline.md)).
- **In Figma**: a stroke that is any other gradient, or more than one stroke; dashes of
  any other lengths.

Not read, and listed under "Known limits":

- **Where the dashes fall.** A browser fits whole dashes to each side, and starts again
  at each corner. Figma runs them around the frame. The lengths are the same, their
  places are not.
- **Dots are square in Figma**, and round in a browser. On a border of 1 or 2 pixels
  they look alike.
- **Where two colors meet at a corner.** A browser cuts the corner on the slant, and on
  a round corner carries each color halfway around. In Figma the band ends straight. On
  borders a few pixels wide the difference is a few pixels at each corner.
- **A frame with a border in bands that a designer resizes** keeps the bands' share of
  the frame until the plugin next writes to its set.
- **Another browser's dashes.** The lengths are the ones Chrome draws, since the reader
  renders in it.

## Changing it

A new numbered record in this folder.
