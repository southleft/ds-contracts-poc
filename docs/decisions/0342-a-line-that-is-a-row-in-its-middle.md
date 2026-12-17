# 0342: A line that is a row in its middle

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`a mixed line has no direction`. A box laid out as a block that holds one line of boxes and words, aligned in the line in more
than one way, was read as neither a row nor a column (`its layout is not a row or a column`), and its variants were drawn with no
auto layout. Arco Design's check box is a label holding the box at `vertical-align: middle`, moved up by `top: -0.09em`
(`position: relative`), beside words on the baseline; its loading button holds the spinner at `vertical-align: -2px` beside its
words. In both the box stands at the middle of the line to within a tenth of a pixel. The check box's set had its words over the
box, and the loading button's variants had the words outside the button. Both reports said so (64 and 1,100 differ).

0130 reads one item alone in its line as a row, 0269 a line whose items all stand in its middle, 0334 a line of boxes at its top
beside words as high as the line. A line that mixes the ways is none of them, though it may stand exactly as a row would.

## What was decided

The reader's page tries such a line as the row it may be, before anything is measured: the element is told `display: flex` (or
`inline-flex`), a row that does not wrap, its items in the middle across it, and along it where its `text-align` puts them; a
shift up or down by `position: relative` on an item is taken off. Where every item then stands where it stood, within half a
pixel on each edge (for words, the edges of the words themselves), and the element keeps its own place and size, it is that row,
and is read as one. Else everything is put back as it was.

It is tried only where an item of the line stands in another way than the baseline (`middle`, a length, or a relative shift up or
down), no item stands at the line's top or bottom, the items are not all in its middle (0269 reads those), there are at least two in
the line (what is out of the layout is left as it is), and the element has no words of its own.

The page alone knows it (the loop after `flat` in `render.ts`): core reads a flex row.

## What it costs

A contract that exists, with such a line, has a row where it had none: its new values come as conflicts, settled with
`--prefer code`. A set drawn with no auto layout is not given one (0081): remove it, and make its contract again before the draw.
