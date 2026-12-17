# 0286. A gutter of margins is no margin

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

Gestalt spaces the items of a row as systems did before `gap`: the row has a margin under zero
on every side (`margin: -8px`), and each item the same margin above zero (`margin: 8px`). At the
row's edges the two cancel, and between two items they are twice the margin. The reader carried
the items' margins (0141, 0164: as margin boxes with padding, or as the gap) and named the row's
margin as not carried. So the Checkbox's helper text stood 8px in from its label and 8px lower,
and its error message 4px in, with "0 differ"; the picture check said 0 of 4 variants alike.

## Decision

**Where a flex box that does not wrap has a margin under zero on a side, and each item that
touches that side has at least as much margin there, the page takes that much off both** before
it measures anything (the loop after `laid` in `render.ts`): the box that much margin off, each
of those items as much. Laid out, nothing moves: the box is as much narrower or lower as its
items have less room. The sides along the row touch its first and its last item, the sides
across it every item. A box with a size stated along that side, a reversed one, a margin in
percent or `auto` is left as it was. Between items the margins stay and are read as before (the
gap).

An item can give the room back by its padding as well: where it paints nothing (no background,
no shadow, no border on that side), has no size stated across that side, and has at least as much
padding there, its padding is what is taken off (Gestalt's helper text under a check box).

Nothing in core knows it. On a contract that exists the parts' padding and the gap come as
conflicts, settled with `--prefer code`.

## What it costs

A dozen lines in the page and a row of the case table.
