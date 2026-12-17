# 0352: Stops in pixels

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`stops in pixels`. LeafyGreen's banner draws its colored edge as a `::before` 13px wide, with a gradient whose stops are in pixels:
`linear-gradient(to left, transparent 6px, <color> 6px)`, and rounded left corners. The reader takes a stop's place in percent only,
so the gradient read can't compare and the set had no edge at all. The picture check flagged all eight variants.

## The decision

A stop placed in pixels, in a linear gradient along an angle or toward a side, is the share of the gradient line those pixels are,
where the box's size is known: the line is as long as CSS makes it, `|w sin a| + |h cos a|`. Not for a gradient sized smaller or
larger than its box (0181, 0259), whose line is its own; that stays can't compare. Said in `gradients` in core's `code-look.ts`.

## What it costs

A few lines. A box whose size changes by combination has another share in each; the reader reads each combination, so the
contract says each.
