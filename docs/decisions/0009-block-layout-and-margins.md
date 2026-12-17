# 0009. Block layout, and margins between items

Date: 2026-12-06. Decided by the agent. The owner handed the picks for the look to the
agent that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

After the seven vocabulary records, what still made a drawn set look different from code
was listed, heaviest first. The heaviest was a box that is not a flex box and has child
elements: it read `can't compare` for its direction, got no auto layout in Figma, and its
parts were drawn on top of each other. Taking that list one piece at a time, before the
rest of Stage 3, was confirmed through the Project's coordinator the same day.

This record adds no field. It says how two fields that are already carried,
`flex-direction` and `gap`, are read from more of what CSS can do.

## Decision

**A plain block is a column.** A box that is not a flex box reads `flex-direction: column`,
with `justify-content` and `align-items` at `flex-start`, when:

- it has child elements, and every one that takes part in the layout is block-level
  (`block`, `flex`, `grid`, `list-item`, `flow-root`, `table`) and does not float, and
- it has no text of its own between them.

A child that is not shown (`display: none`) or is positioned out of the flow (`absolute`,
`fixed`) takes no part. The children of such a box fill its width, as record 0008 already
reads them.

**The gap is the space between items next to each other**, where it is the same between
every two:

- In a flex box: its `gap`, plus the margin after one item and the margin before the next,
  along its direction.
- In a plain block: the larger of the bottom margin of one and the top margin of the next,
  which is how CSS collapses them.

It is a token when one token alone gives that space between every two items: the box's
`gap` with no margins, or one margin with nothing else.

**A margin that became the gap is not named.** Any other margin (around the first and the
last item, on the sides, on the component itself) stays `not carried`.

## Outside the decision

Each of these reads `can't compare` for the gap, with the reason:

- Items that are not spaced evenly.
- A margin that is `auto`, a percentage, or less than zero.

These still read `can't compare` for the direction, as before:

- Text with elements in it, and inline elements side by side (`inline`, `inline-block`,
  `inline-flex`). The space between those comes from the spaces in the markup, not from
  the styles.
- A child that floats. A table's rows and cells.

## Changing it

A new numbered record in this folder.
