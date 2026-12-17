# 0301. A box of the reader's own tag

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

A box the reader makes around an item (0141, 0172) or a row of areas (0148) takes its first styles from an
empty `div` it puts for a moment into the item's own box. Workday's Canvas Kit styles every `div` right
under its checkbox's row (`& > div { height: 1rem; min-width: 1rem; align-self: flex-start }`), so that
empty `div` was 16px high and 16px wide at least, and the box around the Checkbox's square read 16px
where it is as high as the row. In the set the square stood in the row's middle, 1px under where the
browser has it. The picture check passed, as a pixel does; only the rows of layers showed it.

## Decision

**The empty element is of a tag of the reader's own (`dsc-box`), with nothing in its style attribute but
`display: block`**, so a rule that names a tag (`div`, `span`) does not reach it. A rule for every child
(`> *`) still does; none has been seen, and it is in the known limits.

## What it costs

A tag in two places in the page of `render.ts`, and a row of the case table.
