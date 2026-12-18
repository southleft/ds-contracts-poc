# 0377: A size that leaves room

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`a size of 100% less a length, out of the layout, in a box that hugs`. NAV's Aksel draws its switch's focus ring as an `::after` out of
the layout, `height: calc(100% - 24px)`, with no top or bottom stated: the browser puts it 12px down, so it ends 12px from the bottom. A
percent of a box that hugs read can't compare; Figma drew the ring at its frame's first height, 100px, and the end of the draw wrote that
into the contract. The pictures flagged the two focused variants.

## The decision

Such an element, with one side along the size in pixels (stated, or given by 0103) and the other `auto`, is held to both sides: the other
side is the length less the first, and the size is left to them. That is the same box in CSS, and Figma holds it with both sides. Said in
`read` in `render.ts`, after the percents that become pixels (0107, 0125, 0155).
