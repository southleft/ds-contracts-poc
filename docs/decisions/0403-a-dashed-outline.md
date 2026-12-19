# 0403: A dashed outline

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`a focus ring that is not drawn`. Equinor's EDS shows focus with a dashed outline (`outline: 2px dashed`, offset). The reader said
"its outline is not solid" and carried none of it, so every focus variant of the button, the check box and the switch was drawn with no
ring. The pictures flagged them; the facts said "0 differ".

## The decision

`outline-style` is a field of a box, as `border-style` is: solid, dashed or dotted, at rest `solid` (an outline of no width reads at
rest). Figma draws it as the dashes of the ring the plugin draws an outline as, or of the frame's own border where that is the outline
(0191), as long as `border-style`'s dashes (`dashesOf`). Any other style stays can't compare.
