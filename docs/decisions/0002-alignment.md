# 0002. Alignment

Date: 2026-12-06. Decided by the agent. The owner was shown the choice with a
recommendation and answered, the same day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

This widens [0001](0001-vocabulary-v1.md), which lists rows and columns with gap and
padding and says nothing about where their content sits.

## Decision

A box carries two more fields. Neither takes a token.

| Field | Written as | In Figma |
|---|---|---|
| `justify-content` | `flex-start`, `center`, `flex-end`, `space-between`, `space-around` or `space-evenly` | where the items sit along the auto layout's direction |
| `align-items` | `flex-start`, `center`, `flex-end` or `baseline` | where they sit across it |

- **In code** both are read from a flex box. `normal`, `stretch`, `start` and `flex-start`
  all read `flex-start`: that an item stretches is the item's size, not the box's
  alignment. `end` reads `flex-end`. A box that is not a flex box reads `flex-start` for
  both when it has no child elements, the way it already reads as a row.
- **In Figma** both are read from a frame with auto layout, and written to it.
- With one of the three `space-` values, Figma spaces the items itself, so the gap in
  Figma reads `can't compare` ("its gap is automatic"), as it already did.

## Outside the decision

Each of these reads `can't compare`, with the value:

- `last baseline`, `left`, `right`, `stretch` as a `justify-content`, and any value with
  `safe` or `unsafe`.
- A box that is not a flex box and has child elements, as for its direction.
- A frame in Figma with no auto layout.

`align-self` on one item and `flex-wrap` are not read.

## Changing it

A new numbered record in this folder.
