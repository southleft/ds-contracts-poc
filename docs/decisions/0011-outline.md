# 0011. Outline

Date: 2026-12-06. Decided by the agent, under the owner's word of that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

This is the third piece of what still made a drawn set look different from code. A focus
ring is most often an outline. An outline was named `not carried`, so a component whose
only change under focus is its ring got no `focus-visible` state, and no ring was drawn.

This widens [0001](0001-vocabulary-v1.md), which has one stroke and no outline.

## Decision

A box carries three more fields.

| Field | Written as | In code |
|---|---|---|
| `outline-width` | pixels or a token; `0px` for none | the outline's width. An outline with no line (`none`), or the browser's own (`auto`), is `0px`. |
| `outline-color` | a color or a token; `transparent` where there is no outline | the outline's color |
| `outline-offset` | pixels, which may be less than zero, or a token; `0px` where there is no outline | the room between the box and its outline |

**In Figma an outline is a layer of its own.** Figma has no outline, and a layer has one
stroke, which is the border. So the plugin draws the outline as a frame inside the layer:
no fill, a stroke of the outline's width and color, out of the layer's layout, larger
than the layer by the offset and the width on every side, and pinned to all four sides so
it follows the layer's size. Its corners are the layer's corners plus that distance, as a
browser rounds an outline. That draws the offset exactly, whatever is behind it; nothing
is assumed about a background.

- The plugin marks that frame, reads the three fields back from it, and takes it away
  when the width is `0px`.
- The width and the color can be bound to variables. Figma cannot bind a position, so an
  offset from a token is written as its value, and the plugin notes the variable on the
  frame so that the offset still reads as the token.

**States.** A state now counts when it changes an outline, so a component whose focus
ring is an outline gets `focus-visible`.

## Outside the decision

- An outline that is not solid (dashed, dotted, double) reads `can't compare`.
- A focus ring a designer drew by hand is not a frame the plugin marked, so it reads as a
  layer that is no part of the contract, and the outline reads `0px`.
- A state on an inner element (a close button's own focus ring) is still not read: states
  are forced on the component's own element only.
- A text has no outline fields. An element with an outline is proposed as a box.

## Changing it

A new numbered record in this folder.
