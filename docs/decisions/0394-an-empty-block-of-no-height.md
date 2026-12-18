# 0394: An empty block of no height

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`a badge drawn wider`. Wix's single-line text ends in `::after { content: ""; display: block }`: a block 0 high, as wide as its line. Read as a
part of 105.84 pixels, it made the frame in Figma that wide, where the browser's badge is 82: every badge was drawn too wide.

## The decision

An empty `::before` or `::after` that is 0 high or 0 wide, with no margin, no border, no background, no shadow and no outline, is not displayed
(`read` in `render.ts`, beside 0122). The clearfix blocks of three rows of the case table (M98, M99, M102), `display: table`, are this too:
they read can't compare before, and now are not displayed, and the words beside them fill their block as a text alone in its box does (0094).
