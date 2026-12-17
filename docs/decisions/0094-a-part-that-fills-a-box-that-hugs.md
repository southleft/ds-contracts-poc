# 0094: A part that fills a box that hugs

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on the sixth real system read from a clean start. Not read by the
owner yet.

## What was seen

The system trims every text to the height of its capitals: the text's element is
a block with an empty `::before` and `::after`, and stands in a box that is as
wide as its words. Code read the words as filling their element, which is right
in a browser: the element is as wide as the words, and the words fill it. Three
of the system's first five sets were drawn with each letter on a line of its
own, or with no words at all, and the report said "0 differ".

In Figma a layer that fills gives its frame no size. A frame that hugs is as wide
as its other layers, here two empty ones of 0px, and the words were given that.

## Decision

**A part that fills a box that hugs, where the box has other parts and none of
them is as large as the part is, reads "hug".** It is what makes the box that
large, and in Figma only a layer that hugs does that.

- It holds along the width and along the height.
- Another part in the box that is laid out at least as large, and does not fill
  itself, holds the box open: then the part fills, as before. (A rule under a
  title in a column that is as wide as the title.)
- A part that is alone in its box, or stands only among parts that fill too,
  fills as before: there Figma keeps the size the layers had when they were drawn
  (the plugin's `settle`), and the live loop holds that.
- A box that fills a box that hugs is given its size by what is in it, as that
  one is: the rule holds for its parts too. (A label that is as wide as its
  words, a block in it that fills the label, and the words in the block: the
  words hug. Seen on the same system's switch, later the same day.)
- A part out of the layout gives its box no size, so it is never such a part:
  one held to all four sides fills, over whatever else is in the box. (The first
  build left that out, and the first system's ghost Button showed it the same
  night, before anything was written.)
- It is decided in the one place where code's sizes become facts (`codeLook`).

## What it does not do

- Two parts that both fill such a box each hug. The narrower one is then narrower
  in Figma than in the browser, where it is as wide as the wider one. That shows
  where it has a background or a border of its own, or stands at the center.
