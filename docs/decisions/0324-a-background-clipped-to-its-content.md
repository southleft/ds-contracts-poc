# 0324: A background clipped to its content

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Atlassian's Toggle paints its track with `background-clip: content-box` inside 2px of padding. Figma has no such clip:
the set painted the padding too, and every track was 4px wider and higher than the browser's. "Not carried" said so,
and the picture check said 10 of 16 variants looked different.

## The decision

A background of one color clipped to the content box, in an element with padding, no picture and no shadow, is a box
of its own under everything in the element, as 0135 makes one for a picture: out of the layout, at the padding, as
large as the content box, with the corners its radius leaves there (less the padding and border, at least none). The
element is left with no background and holds the box by a position. Said by the page in `render.ts`, beside 0135's
lines. Any other clip stays not carried.

## Costs

Some lines in the page and a row of the case table.
