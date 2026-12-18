# 0370: Words wrapped twice

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`words in a line inside an inline element with none of its own`. Grafana's alert puts its title in a span inside another span, alone in a
line above the message's block. 0298 stands words in a line as a block where their line is as high as the box's, but asked it only of an
inline element with words of its own. The outer span has none, so the box read as neither a row nor a column (can't compare, said under
"Can't compare"), and the set put the title and the message side by side in all four alerts. Every picture said so.

## The decision

An inline element whose words are all in inline elements inside it stands as they do: it is tall in its line (0298) where each of them is,
by the same measure. Said in `tallIn` in `code-look.ts`.
