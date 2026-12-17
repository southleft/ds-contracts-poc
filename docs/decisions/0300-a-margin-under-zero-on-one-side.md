# 0300. A margin under zero on one side across a row

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

Workday's Canvas Kit Checkbox is a row of a box and a label, the items in the middle. The label is 20px
high with a margin of -2px above it, so the row is 18px high, the label hangs 2px above it, and the box,
told `align-self: flex-start`, stands at its top. The reader carried a margin under zero across a row only
where it is the same above and under (0141: a box that much shorter, its item in the middle). With one
side alone it said `label: margin is not carried (-2px)`, the set's row was 20px high, and its box and
label stood 2px lower than the browser's, the box 1px nearer the label. The picture check said four
variants with a focus ring look different; the other eight passed, as a shift that small does.

## Decision

**A margin under zero on one side across a row, where the other side is not under zero, is the box of
0141 that much shorter, its item at the other end** (`flex-end` for a margin above, `flex-start` for one
under; a margin over zero on the other side stays that box's padding). The item stands out of its box
by the margin, as it does in the browser, and the row is as high as the browser lays it out. Both sides
under zero and not the same stays not carried: the item would stand at neither end.

The box's height is the one the browser lays out, as for 0141. Where Figma draws the words in another font than
the browser (a family it lacks), the item is as much taller or shorter there and stands out of its box by that
difference too: Gestalt's small Checkbox, whose label column stood 1px low before this, stands 1.5px high after.
Its report says the words are in another font.

## What it costs

A condition in `held` and one in `inBox`, both in the page of `render.ts`, and two rows of the case table.
Only a new contract, or one with a part for such a box, is read this way (`boxed` on the job).
