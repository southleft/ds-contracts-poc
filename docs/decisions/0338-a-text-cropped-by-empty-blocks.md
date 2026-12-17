# 0338: A text cropped to its capitals by empty blocks and a shift

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`cropped by blocks`. 0098 reads a text cut to the height of its capitals by two empty elements, `::before` and `::after`
as `display: table` with a margin under zero toward the words, and says it as `text-box: trim-both cap alphabetic`, which
Figma draws as a leading trim to the cap height. Sanity UI crops every text another way: the element has `padding: 1px 0`,
its `::before` and `::after` are empty blocks 0 high with a margin under zero (the ascender and descender less a pixel, and
a pixel), and the element is moved down by its descender with `transform: translateY(…)`. What is left is a box from the
top of the capitals to the baseline. None of it was read: the two blocks became parts (one drawn as a line before the
words of a check box), the shift and the margins were named under "Not carried", and the words stood low in every set.
The picture check flagged four of five sets.

## What was decided

An element whose `::before` and `::after` are empty, each `display: table` or a block 0 high, with a margin under zero
among them, is cut to its capitals where its box as drawn runs from the top of a capital of its words to their baseline,
each to a tenth of the font size. Measured in the page: the words' baseline from their line box and the font's metrics, as
the browser places it, and a capital's height from the font. Where it holds, the two ends are no parts, the trim is
`cap alphabetic` (0098), and the element's padding along the block and its transform are taken as the crop's own: none.
0098's own form still holds by its own test.
