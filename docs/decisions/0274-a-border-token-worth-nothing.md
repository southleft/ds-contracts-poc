# 0274. A border width bound to a token worth nothing is that token

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-15 ("Yes, 16,500"). The owner has not read it. This
record was written before any code for it.

## What was wrong

PatternFly gives a label's border a width from tokens that are `0px` by default and wider
on hover or in high contrast. The plugin drew the layer bound to each variable, at 0, with
no stroke color. Core reads a layer with no stroke as no border, whatever is bound (rightly:
a frame with a width of 3 and no stroke draws nothing), so Figma read a plain `0px` against
the contract's token, and 576 values of the label differed right after the first draw.

## Decision

**A border width that is bound to a variable and stands at 0 reads the variable's token,**
stroke or none (`readField` in `figma-look.ts`); a width the layer does not stand at 0 with
no stroke stays `0px`. Its worth is `0px`, so the border's color and style still read as none.

## What it costs

Two lines in `readField` and one more case in the test that holds the other.
