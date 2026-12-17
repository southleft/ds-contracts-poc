# 0298. Words alone in their line between blocks

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

The small size of Elastic's EUI Callout puts its title, a `<p>` told `display: inline`, before its text, a
block, in one box. The browser gives the title a line of its own and the text the line under it. The
reader knew a box in the line between blocks as one that stands as a block does (`stacks`), but only a
box of its own (`inline-block` and the like), not words in the line; so the box was neither a row nor a
column, said can't compare, and the set drew the title and the text side by side. The report named it.

## Decision

**An element in the line with words, alone in its line between blocks (or before or after them), stands
as a block does, where its line height and its font size are at least the box's**: the line is then as high
as the element's own line height, which is how high Figma draws the text (`alone` in `stacks` in
`code-look.ts`). With a smaller line height the line is as high as the box's, and it stays can't compare.

## What it costs

A condition and a row of the case table.
