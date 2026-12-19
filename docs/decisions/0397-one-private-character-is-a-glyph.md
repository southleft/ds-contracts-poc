# 0397: One private-use character is a glyph

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`a message whose icon passed as words`. Jøkul's message shows its icon as one character of its icon font (`` and the like, a
code point of the private-use area), with the font mapped to Material Symbols in Figma. The set showed the outline "info" icon in every
variant, where code shows a filled check, warning or error; the picture check said 8 of 8 look the same, "but for its words, which are in
another font". 0389 takes a run of text for an icon font's glyph only where it has three letters or more (a ligature's name); one character
was taken for words, and words in another font are excused.

## The decision

A text of one character from a private-use area (U+E000 to U+F8FF, and the planes 15 and 16) is a glyph as a ligature's name is (`glyph` in
the page of `pictures.ts`): the picture check holds its room and its pixels as 0391 does. Which glyph an option shows, and a fill given by
`font-variation-settings`, stay named under "Not carried".
