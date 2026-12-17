# 0107: A percent of a box whose size is set in pixels is pixels

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on the first system's Button while it loads. Not read by the owner
yet.

## What was seen

The Button shows a spinner while it loads: eight leaves in a box 16px square,
each `left: 43.75%`, `width: 12.5%`, with a `::before` that is `height: 30%` of
the leaf, and a turn (0100). A size or a side in percent read can't compare
("its width is 12.5%"), 960 values three times over on that one component, and
nothing was written for them: read through the connector, the leaves stand at
the left edge in Figma, 1 wide, with nothing to see in them. The layer is shown
by a true/false property, so no variant's picture has it and "0 differ" said
nothing.

## The decision

A width, a height or a side stated in percent is the number of pixels the
browser laid it out at, where the box it is a percent of has that size set in
pixels: stated in pixels itself, or in percent of a box that has, up to the
component's own element and no further. The reader's page says it; nothing else
knows it.

Not changed: `100%`, which reads `fill` (or the laid-out size, 0070); a side at
`50%`, which with a shift of half the part's own size reads `center`; a percent
of a box that hugs or fills, which is can't compare as before, since its pixels
change with what is in the box or with the width the component is shown at; a
part out of the layout in a box with no position of its own (0103).

## What it does to a contract that exists

Values that read can't compare get pixels in code, where the contract has what
Figma stood at after the draw: a conflict that "has not agreed before", settled
with `dsc sync --apply --prefer code`.

## What it does not do

A new stylesheet says the pixels, not the percent. They are the same while the
box keeps its size, and a render proves it at the sizes the contract has.
