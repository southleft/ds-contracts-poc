# 0015. Elements placed out of the flow

Date: 2026-12-06. Decided by the agent, under the owner's word of that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

This is the next piece of what still made a drawn set look different from code. An
element with `position: absolute` is taken out of its box's layout and held at a distance
from the box's sides: the thumb of a switch, the line under a tab, a dot on the corner of
a picture, a close button in a corner, an overlay. Most pseudo-elements in a real system
are placed this way. Such an element was drawn in the flow, where it pushed the rest
aside, or, for a pseudo-element, left out ([0013](0013-pseudo-elements.md)).

## Decision

**Every part carries four more fields: `top`, `right`, `bottom`, `left`.** Each is
`auto`, pixels (which may be less than zero) or a token. A part in the flow has `auto`
for all four. A part with a distance on any side is out of the flow.

| In code | Reads as |
|---|---|
| an element in the flow | `auto` on all four |
| `position: absolute`, in a parent that has a position of its own | each side as the styles state it |
| a side that is `auto` while the other side of that pair is stated | `auto` |
| both sides of a pair stated, and a size stated too | the far side (`right`, `bottom`) is `auto`: a browser leaves it out |
| both sides of a pair stated, and no size | both, and the size reads `fill` |
| a size of `100%` | `fill`, and the side that is not stated reads as minus the one that is: the element is as large as its parent and starts that far in |
| a move by `transform` that is only a shift in pixels | added to the sides that are stated |

The distances are from the inside of the parent's border, as in CSS.

**In Figma** the layer is taken out of its frame's auto layout ("absolute position") and
held by its constraints: to the left, to the right, or to both, and the same from top to
bottom. The plugin places it from the four fields, and reads the four fields back from
where the layer stands and what holds it. A layer held on both sides reads `fill` for
that size.

- **Tokens.** Figma cannot bind a position to a variable. As for an outline's distance
  ([0011](0011-outline.md)), the plugin writes the value and notes the variable on the
  layer, with the value it stood for. A layer that is moved afterwards no longer reads as
  the token.
- **The component's own element** has no place of its own in a contract: where it stands
  is for whatever uses it. It reads `auto`.
- **A pseudo-element out of the flow** is proposed as a part like any other.

## Outside the decision

Each of these reads `can't compare`, with the reason:

- **`position: fixed`**: placed against the window, which a component set does not have.
- **A parent with no position of its own**: the element is placed against an element
  further up. Figma places a layer against the frame it is in.
- **A pair with no side stated**: the element stands where it would have stood in the
  flow, and no side says where that is.
- **A side that is not pixels** (`50%`, `calc(...)`). So an element put in the middle with
  `top: 50%` and a `transform` of `-50%` is not carried yet.
- **In Figma, a layer held to the middle or scaled with its frame**, and any layer in a
  frame that has no auto layout.

Named as `not carried`:

- **A `transform`** on an element in the flow, and one that turns or scales.
- **`position: relative` with a side stated**: the element is moved from its place.

Not read, and listed under "Known limits":

- **Which of two overlapping things is on top.** Figma draws layers in the order of the
  parts. A browser draws what has a position above what has none, and `z-index` changes
  that.
- **`overflow: hidden`.** In code what sticks out of a box is cut off. In Figma it shows.
- **`position: sticky`**, which reads as in the flow.
- **A page written right to left**, where a browser leaves out `left`, not `right`.

## Changing it

A new numbered record in this folder.
