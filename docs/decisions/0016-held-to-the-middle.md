# 0016. Held to the middle

Date: 2026-12-06. Decided by the agent, under the owner's word of that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

Record [0015](0015-out-of-flow.md) carries an element that is out of the flow by its
distance to the sides of the part it is in, and left one common case as `can't compare`:
an element put in the middle. In code that is `top: 50%` with a `transform` that moves the
element back by half its own height. An icon in an input, a close button in a bar and the
thumb of many switches are placed this way.

## Decision

**`top` and `left` can say `center`.** `top: center`: the part is held to the middle of
the part it is in, from top to bottom, and `bottom` is `auto`. `left: center`: the same
from left to right, and `right` is `auto`. The other pair says what it says.

```json
"styles": { "top": "center", "right": "{space-3}", "bottom": "auto", "left": "auto" }
```

- **In code** a pair reads so when one of its sides is `50%`, the other is `auto`,
  and a `transform` shifts the element back by half the size it is laid out at: `top:
  50%` with a shift of minus half its height, or `bottom: 50%` with plus half. The
  browser gives the shift in pixels, so the reader holds it against the element's own
  size.
- **In Figma** the layer's constraint is "center", and the plugin puts the layer in the
  middle of its frame, inside the border. A layer with that constraint reads `center`
  when it stands in the middle, to within half a pixel.
- **`right` and `bottom` never say it.** One word in one place is enough, and a contract
  cannot then say two things about one pair.

## Outside the decision

Each of these still reads `can't compare`, with the reason:

- **Any other percent**, and `50%` with a shift that is not half the element's size.
- **The middle by other means**: both sides stated with `margin: auto`, a `calc(50% -
  8px)`, or a flex box that puts an element with no side stated in the middle.
- **In Figma, a layer with the "center" constraint that does not stand in the middle.**

## Changing it

A new numbered record in this folder.
