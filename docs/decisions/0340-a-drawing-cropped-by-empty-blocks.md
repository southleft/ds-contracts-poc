# 0340: A drawing cropped by empty blocks

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`cropped drawing`. Sanity UI shows its spinner in the same scaffold as its words (0338): an element with a pixel of padding, empty
`::before` and `::after` blocks 0 high with margins under zero, and a shift down. It holds no words but one drawing, 26px, in a box
12px wide, given a margin of -7px on every side so that it stands over the box's middle. Nothing of the scaffold is carried: 0138
took the shifted box out of the layout at the pixels it was read at (with longer sample words, so 11px right of the middle the set
has), the ends' margins and the drawing's were named as not carried, and the drawing hung from the box's top left corner. All 75
loading variants of the set showed the spinner below and to the right of the button, and the picture check flagged each.

## What was decided

An element cropped by empty blocks (the ends of 0098 or 0338) whose only content is one drawing with margins under zero, where the
drawing's middle stands within a tenth of the font size of the middle of the element's box as laid out, stands for the drawing.
Before anything is measured the page takes the scaffold off: the element's padding and shift, its two ends, and the drawing's margins,
and the drawing is a block. The element then hugs the drawing in the place its box gives it. The pictures are taken in a page of
their own and keep the scaffold. Where the drawing stands elsewhere nothing changes.
