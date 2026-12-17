# 0102: A part scaled to nothing is not displayed

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on what the second system's Checkbox showed after 0100 and 0101. Not
read by the owner yet.

## What was seen

The Checkbox keeps its tick in the page while it is not checked, at
`transform: scale(0) rotate(-45deg)`: a browser paints nothing of it. The set drew
it, at its full size, a white corner in the empty box, with "0 differ": a scale is
not carried, so the line stood under "Not carried" and the part's other values
matched. A progress bar at nothing is made the same way (`scaleX(0)`) in two of
the systems read.

## The decision

An element whose transform leaves it no area (a scale of 0 along either way) is
not displayed, as one kept for a screen reader is (0086). The reader's page says
so; nothing else knows it. In Figma the layer is hidden in those variants (0047).

## What it does to a contract that exists

Such a part reads `display: none` where the contract has it shown: "changed in
code", and the next `dsc sync --apply` hides the layer there.

## What it does not do

- Any other scale (`scale(0.95)` on a pressed button) stays not carried.
- An element at `opacity: 0` is carried as that, and one at `visibility: hidden`
  stays named under "Not carried".
- A new stylesheet says `display: none` for such a part, not the scale.
