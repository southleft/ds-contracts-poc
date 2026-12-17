# 0355: Placed where no name is

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`auto-placed beside named`. LeafyGreen's check box label is a grid of named areas in one row, `"check text"`: the box names
`check`, and the words name nothing, so the browser places them in the first cell no item takes, `text`. 0142 reads named areas in
one row only where every item names its area; the label's direction read can't compare, and the set drew it with no gap.

## The decision

In a grid of named areas in one row, an item placed by no line and no name stands where the browser's placement puts it: in the
next column, after the last such item, that no item names. With none left it stays can't compare. Said in `lane` in core's
`code-look.ts`.

## What it costs

A few lines.
