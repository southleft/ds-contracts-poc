# 0389: A glyph is no words

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`an icon taken for words`. Kaizen draws its icons with Material Symbols, a font whose ligatures turn `warning` or `check_circle` into one
glyph. Figma has another cut of it, so the picture check took the glyph for words in another font and left its room out. Every notification
in Figma showed the same outlined `info`, where code shows a filled triangle, a filled circle or a tick, and 40 of 40 pictures passed: a
wrong set that looked right.

## The decision

A run of three letters or more drawn no wider than 1.1 times its font size is a glyph, not words (`glyph` in `ALONE` in `pictures.ts`): its
room is held as any other picture. The 40 notifications now read 0 of 40. Carrying an icon font's glyphs (which glyph each option shows, its
fill axis) is not done: the report names it under "Not carried".
