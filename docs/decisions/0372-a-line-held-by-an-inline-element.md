# 0372: A line held by an inline element

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`a line of a box and words in their middle, inside an inline element`. The Salesforce system's check box is a `label` in the line, holding
its box (`inline-block`) and its words (a `span`), both `vertical-align: middle`, each with a margin of 8px on its right. 0269 reads such a
line as a row only where the box holding it is a block and the words are its own. Here the line's element is inline and the words are a
child's, so the label read as neither a row nor a column, its margins were not carried, and the set had the words against the box, 2px off.

## The decision

An element in the line whose items all stand in its middle, in one line, is a row whose items stand in the middle, as 0269 has it, also
where the words are an inline child with no elements in it. Such a child's middle is its words' middle, which
is where `middle` puts it, so the row holds within a pixel. Its padding and margins above and under do nothing in the line and are not read
as room. Said in `middled` in `code-look.ts`, and for the padding and margins in the loop after `around` in `render.ts`. The room after the last
item stays not carried.
