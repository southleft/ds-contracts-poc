# 0271. A box of one color masked by a drawing is that drawing

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-15 ("Yes, 16,500", for the faults that systems read
cold turn up). The owner has not read it. This record was written before any code for it.

## What was wrong

Blueprint's check box draws its tick as an empty box of one color with
`mask-image: url("data:image/svg+xml,…")`, `mask-size: contain` and the mask in the
middle. A mask was "not carried", and the report said in its first lines that code draws
a box cut to a shape (0158). The set had a white square where the tick should be: 24 of
32 variants looked different, with "0 differ". Icons drawn this way are common: a mask
lets one drawing take any color.

## Decision

1. **An empty element of one plain color, with no border and no padding, masked by one
   SVG picture written into the stylesheet, whole (`contain`, in the middle, not repeated),
   is that drawing in the color**, as a box cut to a polygon is (0230): the SVG's own view,
   at the box's size, every paint in it the element's color, with `data-cut="mask"`. Said
   by the reader's page (`cutOf` in `render.ts`) and nowhere else.
2. A mask that is a file, a gradient, repeated, sized or placed otherwise stays as before:
   not carried, and named at the top of the report.
3. It is read where 0230 reads a cut: a new contract, or one whose markup has `data-cut`.
4. **An element with nothing in it that paints nothing, where another mount has it as a cut
   drawing, is that drawing with opacity 0** (`blank` in `code-look.ts`, in `partOf` and
   in the loop over parts in `codeLook`). Blueprint's tick has its mask only when checked:
   the part was made from the mount at rest, and lost the drawing.

## What it costs

A few lines in `cutOf`, and a row of the case table.
