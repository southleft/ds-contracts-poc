# 0331: The rows of a grid of areas

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

0148 reads a grid whose named areas are rows as a column, and its rows were taken as the browser laid them out, in
pixels. A row as large as what is in it holds its item's margins as well. Spectrum's inline alert gives its content
`margin-block-start: 16px`: the reader carried that margin as the column's gap (0164), and the row of 37px told the
text to be 37px high, 16px of it the margin again. The set stood 17px taller than the component, with "0 differ".

## The decision

The rows of such a grid are read as its styles say them (`computedStyleMap`, beside the line for 0328 in `render.ts`):
a row of `auto` is as large as what is in it, which is the item's own size. A row in pixels stays its pixels. 0328 still
asks the laid-out rows which one is as high as nothing.

## Costs

One line in the page and a row of the case table.
