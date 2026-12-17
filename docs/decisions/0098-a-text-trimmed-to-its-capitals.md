# 0098: A text trimmed to its capitals

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on the sixth real system. Not read by the owner yet.

## What was seen

The sixth system cuts every text's box to the height of its capitals: the room a
line leaves over the capitals and under the baseline is taken away, so that
padding is measured from the letters. It does it with two empty elements, one
before the words and one after, each `display: table` with a margin under zero
toward the words. Its Badge and Button were drawn 12px higher in Figma than in
a browser, with "0 differ" (0095 has why a gap under zero cannot say it).

Both sides have a word for it.

- CSS: `text-box: trim-both cap alphabetic`. A browser answers `cap alphabetic`
  for it. Measured on 2026-12-12 in Chrome 158: a 16px Arial line of 24px is
  11.47px high with it, and a capital H is 11.45px.
- Figma: a text's vertical trim, "Cap height to baseline" (`leadingTrim` in the
  plugin's words).

## Decision

**The trim is a field of a text's look: `text-box`.** Its words are `normal`,
which is the resting value and is left out of a contract, and `cap alphabetic`.
It is compared, merged and written as any other word of a text.

Code says `cap alphabetic` for a text in two cases.

1. **The property.** The element the words are in has it, as the browser answers
   it. Any other trim (one side only, or to the small letters) is can't compare
   with the browser's words for it.
2. **Two empty elements.** The element has an empty `::before` and an empty
   `::after`, both `display: table`, the first with a margin under zero below it
   and the second with one above it, **and** the line's height less the two
   margins is the height of a capital H in the font the browser drew, to within
   a tenth of the font size. The two elements are then the trim: they are no
   parts, and their margins are not listed. Where the height is not a capital's,
   nothing changes: the two are parts as before, and 0095 says what the gap is.

A text in an element in the trimmed element's line (a `span` around the words)
reads the trim as well. CSS does not hand the property down, but the line that
is trimmed is the one those words are on. So does a text in a block that is
alone in the trimmed block (the sixth system's Badge): a browser trims that
block's line, top and bottom. With a second block beside it each has one side,
and neither reads trimmed.

Only a block has a line of its own. A row or a grid with the property trims
nothing in a browser, and reads `normal`. A button and an inline block do trim.
(Each of these was asked of Chrome 158 on the day, with the property.)

Figma says `cap alphabetic` for a text whose vertical trim is "Cap height to
baseline", and `normal` for one with none. A write sets one or the other.

A new stylesheet (0040) gets `text-box: cap alphabetic`, and its render proves
it as it proves every declaration.

## Why a tenth of the font size

The sixth system's own font is not in its package: the browser draws a fallback,
whose capitals are 0.07 of the font size lower than the ones the margins were
made for. A trim to the small letters is 0.2 off. A tenth tells the two apart
and lets a fallback through. The line's height and the margins are used, not
the height the element is laid out at: a `span` in the line with room under it
makes the line deeper (the Badge's is 1.2px deeper), and the trim is the same.

## What it does to a contract that exists

The field joins every text of every contract. Where both sides say `normal`
the contract has not said so yet (0019), and the first `status` after the
upgrade reads `values only in code and Figma; sync adds them to the contract`
for every component. One `dsc sync --apply` records them; it writes nothing to
code or to Figma. Seen in the six older beta folders, and done there. The guide
has the line.

## What was seen once it was built

The sixth system's Badge is 26.2 high in Figma where a browser has 25.4 (it
was 36.2), its Button 46.5 and 37.4 where a browser has 48 and 38.4 (60.5 and
48.5). Figma gives a trimmed text a whole number of pixels: 9 for 12px Inter,
10 for 14px, 11 for 16px.

## What it does not do

- The capitals are the height the font on each side has. Where Figma draws
  another family for code's (`figma.fonts`, 0065), the text is as high as that
  family's capitals: Inter's are 0.73 of the font size, the sixth system's 0.78.
- A trim on one side only, or to anything but the capitals and the baseline, is
  not carried: Figma has no word for it.
- A browser that does not know `text-box` shows a new stylesheet's text
  untrimmed. Chrome, Edge and Safari know it.
- Something else in a trimmed line that is higher than the capitals (an icon)
  sticks out of the line in a browser. In Figma the row hugs it.
