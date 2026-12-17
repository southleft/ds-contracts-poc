# 0334: A line at its top

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Cloudscape's loading button is a block with one line: a spinner (`inline-block`, `vertical-align: top`, a 4px margin
after it), a space, and the words, as high as the line. A line was a row only with every item on its baseline (0130) or
every box in its middle (0269), so this one read "its layout is not a row or a column", and the set drew the spinner
against the words: 8px short of the browser, flagged by the picture check.

## The decision

A line with no words of its own, of more than one item, whose boxes are all at its top and whose words stand on its
baseline at least as high as the box's own line (0298's `tall`, now `tallIn`), is a row whose items stand at its start
(`topped` in `code-look.ts`). The room between them is read as for any line: margins and the room white space takes.
A button still puts its line in its middle.

## Costs

One predicate in core and a row of the case table (M334). Nothing on the page.
