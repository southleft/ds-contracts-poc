# 0312: A glyph of an icon font is a drawing

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Semantic UI's Checkbox draws its check and its dash as letters of a font of its own ("Checkbox"), put into the label's
`::after` by the stylesheet: `content: "\e800"`. The font is in the stylesheet as a file. Figma has no such font and no way
to be given one, so the report said to name a family Figma draws in its place, which no family is: the set was drawn with
no check in any variant. Icon fonts are common (Font Awesome, PrimeIcons, Semantic UI's own icons), and each was a part a
person could not carry.

## The decision

A `::before` or `::after` whose words are one character of Unicode's private use area (U+E000 to U+F8FF), the place every
icon font keeps its glyphs, is a drawing: the outline of that glyph, read from the font file its `@font-face` names, painted
in the text color, where the browser lays the glyph out in the box (its `text-align`, its line height, the font's ascent and
descent).

- The page fetches such fonts before it reads, as it does pictures, and only where cuts are read (a new contract, or one
  with a drawing the tool made: `data-cut="glyph"`).
- TrueType outlines, in a `.ttf` or a `.woff`. A `.woff2`, or outlines in CFF (an `.otf`), are not read: the words stay
  words, and the font is named as before. So is a glyph made of other glyphs.
- A ligature (`check` as a word in Material Icons) is no character of that area and stays words.

## Costs

A reader of the font's tables (`head`, `hhea`, `hmtx`, `cmap`, `loca`, `glyf`) in the page of `render.ts`, the fetch before
the read, and a test.
