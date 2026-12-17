# 0296. What a clip hides in the flow keeps its room

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

Elastic's EUI Switch slides a row of two icons, a check and a cross, inside its clipped track: off,
the check lies wholly outside the track and the cross shows beside the knob. 0104 says what lies
wholly outside a box that clips it is not displayed, and the reader said so of the check. In Figma a
hidden layer takes no room in its auto layout, so the cross moved into the check's place, under the
knob, and the set's switches had no icon. The picture check said three of eight differ.

## Decision

**What lies wholly outside a box that clips it is not displayed only where it is out of the layout.
In the flow it keeps its room and is not seen: opacity 0**, as 0281 says for what a clip cuts away
whole (one condition in the lines for 0104 in `read` in `render.ts`). Not inside a box kept for a screen
reader (0086), which is not displayed with all that is in it: the first sweep after this change found React
Aria's hidden input, in its 1px box, shown at opacity 0, and its box's items then read on the baseline.

## What it costs

One condition and a row of the case table.
