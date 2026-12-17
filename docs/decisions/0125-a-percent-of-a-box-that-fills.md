# 0125: A percent of a box that fills, in a component shown at a declared width, is pixels

Date: 2026-12-13. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the eighth real system. Not read by the owner yet.

## What was seen

The eighth system's Card shows a skeleton while it loads: four bars, the last
one `width: 61%`. The bar's box is a list that fills the Card, and the Card
fills the width it is shown at. [0107](0107-a-percent-of-a-box-set-in-pixels.md)
gives a percent its pixels only where the box has its size set in pixels, so
the bar read can't compare ("its width is 61%"), nothing was written for it,
and its layer stood 0.01 wide: the loading variants had three bars where the
browser has four. The line was in the report, under "Can't compare".

0107 left this out because the pixels "change with the width the component is
shown at". But a component that fills is shown at a declared width on both
sides ([0050](0050-shown-at-a-declared-width.md)): the contract has that width,
the set is drawn at it, and a look counts only where code was rendered at it.
At that width the bar is 164.7px in the browser, every time.

## Decision

**A width or a side in percent of a box that fills its own box, and so on up to
the width the component is shown at, is the pixels the browser laid it out
at.** A box fills where it states no width and is as wide as the box it stands
in has room. The chain ends at the width the mount is shown at; a component
that is shown at no declared width has no such end, and its percents read as
before.

The reader's page says it, beside 0107, and nothing else knows it.

## What it does not do

- A height in percent of a box that states no height is as before: a box does
  not fill a height by stating nothing.
- `100%` still reads "fill", and a side at `50%` the middle.
- The pixels hold at the declared width. Resized by hand in Figma, the layer
  keeps them; code keeps its share.
- On a contract that exists the pixels come as a conflict ("have not agreed
  on it before"), settled with `dsc sync --apply --prefer code`.

## How it is held

A row of the case table: a bar at 61% in a list in a box that fills, shown at
320px, reads its pixels; the same with no declared width reads can't compare.
The Card's loading variants beside the browser: four bars.
