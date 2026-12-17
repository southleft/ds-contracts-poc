# 0288. An empty element in the line is not displayed

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

Gestalt's banner has an empty `span` before its message: no words, no element in it, nothing
painted, 0px wide in its line (18px high, the line's height). The reader gave it no laid-out
size, so it read "hug". Figma's frame for it hugs nothing and stands at 0 by 0, so every sync
wrote "hug" to Figma and read 0px back: 44 values that differ after every write, which sync
said it settles.

## Decision

**An element in the line (`display: inline`) with nothing in it, no `::before` or `::after`,
and nothing painted (no padding, border, background or outline) that is 0px wide is not
displayed**, but a line break (`br`, `wbr`), which moves the words after it, and the component's own element, which is what is shown, (a line beside those for 0102 and 0281 in `read` in `render.ts`). It takes no room
along the line and shows nothing; a layer Figma hides has no word on its size (0273). A text
whose element has no words in a mount was already not displayed there (0124).

Nothing in core knows it: a stand-in look in a core test has to say `display: none` itself.

## What it costs

One line in the page and a row of the case table.
