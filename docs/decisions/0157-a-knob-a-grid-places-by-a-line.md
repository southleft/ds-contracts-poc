# 0157. What a stylesheet draws alone in a grid, placed by a line

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

## What was wrong

The sixteenth system's Toggle draws its knob as `::before` of an `<input>` that is a
grid of three columns, `0fr 1fr 1fr`, and `1fr 1fr 0fr` where it is on. The knob is put
in the second column by a line (`grid-column-start: 2`) and is as wide as that column
(`width: 100%`). The reader asked nothing about the line. "100%" was read against the
whole grid, so the set had a bar as wide as its track in every variant, on and off
alike, with "0 differ". Nothing in the first lines said so.

## Decision

**0147 holds for it too: what a stylesheet draws alone in a box with a height of its
own is said by the reader's page as out of the layout, at the place the browser gives
it. In a grid that place is the column the line names.**

- The left side is the box's padding, the columns before the line as wide as the
  browser laid them out, and the gaps between them.
- A width or a height that is a percent or not stated is the pixels the browser laid out
  (a stated one stays: the laid-out one is a hair off), and its far sides are none:
  in the layout `100%` is of the column, out of it the same words are of the whole box.
  This holds for what 0147 says too.
- Only for a line counted from the start (`2`, not `-1`, a name or a span), in the
  grid's first row, with the columns as wide together as the box has room, and an item
  that is not moved inside its column (`justify-self` left alone, `start` or
  `stretch`). Anywhere else in a grid nothing is said of its place, as before.
- `position: relative` with no distance on any side is no move: 0147 took only
  `static`.

## What it does not do

- An element (not drawn by a stylesheet) placed by a line is not read this way.
- More than one thing in the grid: nothing changes.
- A grid read from the right (`direction: rtl`) is not looked for.

## What it does to a contract that exists

The knob's place and width come as a conflict with the set, settled with
`--prefer code`.
