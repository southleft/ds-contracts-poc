# 0130: One box alone in its line is a row

Date: 2026-12-13. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the ninth real system. Not read by the owner yet.

## What was seen

The ninth system's link Button is a `button` with one `span` in it, and the
span is `inline-flex` with `vertical-align: middle`. A line of inline items
is read as a row only where every item stands on the baseline: with another
`vertical-align` the items stand at different heights, which a row in Figma
has no word for. So the Button's layout read "not a row or a column" in 48 of
288 combinations, those variants were drawn with no auto layout, and their
words stood at the left edge.

## Decision

**One inline item alone in its box, where the box has no words of its own, is
a row, whatever its `vertical-align`**: there is nothing beside it to stand
higher or lower than. Where the row stands in the box is said by `text-align`,
as for any line of items. In a `button` the item is in the middle from top to
bottom, as a button's own words are; elsewhere it is on its line, as before.

## What it does to a contract that exists

A box that read "not a row or a column" for this reason now reads a row. A
set drawn while it did has frames with no auto layout there, and nothing
gives them one (0081): remove the set through the plugin and draw it again.

## How it is held

Two rows of the case table: the item alone in a `button`, and in a `div`.
