# 0269. A line whose items stand in its middle is a row

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-15 ("Yes, 16,500", for the faults that systems read
cold turn up). The owner has not read it. This record was written before any code for it.

## What was wrong

Blueprint's check box and switch are a label that is a block, with the box drawn as an
`inline-block` and the label's own words after it. The box has `vertical-align: middle`.
A line of inline items is read as a row only where every item stands on the baseline
(`runs` in `code-look.ts`), or one item stands alone with no words (0130). So the label
was "its layout is not a row or a column", its set was drawn with no auto layout, and
both sets differed after every draw (288 and 144 values): the box at the top left, the
words 0 wide under it.

## Decision

1. **A box that is not a flex box or a grid, whose items in the line are all boxes
   (`inline-block` and the like, a drawing, an image) with `vertical-align: middle`, with words of its own or more than one item, is a row**
   (`runs`), as one whose items stand on the baseline is.
2. **Its items stand in the middle across it**: `align-items` reads `center`. The
   browser puts the middle of such an item at the middle of the small letters, which is
   not always the middle of the line; the picture check holds the difference.
3. One item alone with no words stays as 0130 has it. Words of an inline element in the
   middle of the line are no box: that line stays no row.

## What it costs

Two lines in `code-look.ts`, and a row of the case table.
