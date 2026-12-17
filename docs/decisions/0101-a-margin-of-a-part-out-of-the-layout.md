# 0101: A margin of a part that is out of the layout

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on what the first real turn (0100) showed. Not read by the owner yet.

## What was seen

The second system's Checkbox places its tick with `top: 6.5px` and pulls it up with
`margin-top: -3px`. Once the tick was turned (0100) the set showed a tick, 3 px too
low: the report said `after: margin is not carried (-3px)` under "Not carried", and
the side read 6.5px. The box the tick lies in has a margin of 1px the same way, and
stood a pixel off.

## The decision

A margin in pixels on a part that is out of the layout is part of where it stands,
and goes into its sides, where a shift already goes (the reading of 0100 and before).

- A side that is stated has its own margin added: `top: 6.5px` with
  `margin-top: -3px` reads `top: 3.5px`.
- Where a size is stated and both sides are, the far side says nothing in CSS, and
  nothing here.
- The margins along a pair of sides are then no longer named under "Not carried".
  A margin that is not in pixels (`auto`, a share) stays named there, and changes
  nothing, as before. Auto margins that hold a part to the middle were carried
  already.

Nothing changes in Figma or in the contract's format: a side is a distance.

## What it does to a contract that exists

A part placed this way reads another distance than the contract has: "changed in
code", and the next `dsc sync --apply` moves the layer.

## What it does not do

- A margin of a part in the layout, which is carried only where it became the gap
  of its box.
- A new stylesheet writes the side with the margin in it, and no margin.
