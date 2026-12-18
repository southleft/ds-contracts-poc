# 0383: A line of its own

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`a hint beside its label`. NHS.UK's check box and radio button are a row that wraps: the input, its label, and a hint with `width: 100%`,
which the browser puts on a line of its own under the label. The width read "fill". In a frame in Figma that wraps, a layer that fills takes
what its line has left, so the set had every hint beside its label, in all 32 variants. The pictures said so; nothing else did.

## The decision

A width of `100%` across a row that wraps is the pixels the browser laid out, said by the reader's page beside the lines for 0107 and 0125
(`read` in `render.ts`). In Figma a layer that wide does not fit beside another, and goes to a line of its own. Like those, it holds at the
width the component is shown at. On a contract that exists the pixels come as a conflict, settled with `--prefer code`.
