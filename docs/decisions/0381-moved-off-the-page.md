# 0381: Moved off the page

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`a hidden control drawn`. USWDS keeps its check box's own input for a screen reader by moving it out of the layout far to the left
(`position: absolute; left: -999em`). The reader read it as a part out of the layout at that place, and the set drew a native check box
under the tile and beside the label, in every variant.

## The decision

An element out of the layout whose box lies wholly to the left of the page or above it is not displayed, said by the reader's page
(`read` in `render.ts`, before the lines for 0104), as 0086 says of what is clipped to a pixel. Nothing in core knows it.
