# 0360: A baseline with no words

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`baseline of a wordless item`. LeafyGreen's check box label is a row aligned on its baseline: the drawn box, which has no words, and
the label's words. Chrome gives the box the baseline of the drawing in it, and stood it 1px under the top, the words at the top.
Figma aligns a frame with no text by its bottom edge: the set had the words 3px lower than the browser. The picture check passed
four of its six variants: where one side lacks the font, words may stand 3px off and count as the same.

## The decision

In a row aligned on its baseline where an item that is aligned so has no words anywhere in it, every item stands where the browser
put it: the row is read as aligned to its top, and each item's distance from the top is its margin there (a margin box of 0164,
where boxes are made). Said in `roomsOf` and beside 0219's line in `render.ts`.

Only where every item stands on the baseline (a row with an item aligned on its own is 0219's), and none stands above the row's
top: a distance under zero is no padding of a margin box. Ring UI's close button stands 6px above its alert's padding; a first
form of this lost that, and half the alert's pictures. Nor where an item is a block holding a line: its height is the line's, and
where its box stands in that line is 0218's to say. Ring's check box stands 2.3px down in such a line, which Figma's baseline gave
back before and a first form of this did not.

## What it costs

A few lines. A contract that exists reads its row's alignment as a conflict, settled with `--prefer code`, and makes no margin box
until it is made again.
