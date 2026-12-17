# 0174. What is placed against a box further up has a place

- **Date:** 2026-12-13
- **Decided by:** the agent, on the owner's word of that day ("I want it to be able to have
  total coverage")
- **Status:** decided
- **Widens:** [0103](0103-the-place-the-browser-gave-it.md), which gives a place only in a box
  with a position of its own

## What is wrong

`placed-further-up`. In CSS an element out of the layout is placed against the nearest box with
a position, and that need not be the box it is in. In Figma a layer is placed in the frame it is
in, always. The tool read such a place as can't compare ("it is placed against an element
further up, not the one it is in") and drew the layer in its frame's row. Eight components of
five systems have it. A search field had its icon beside the field instead of in it, in every
one of twelve variants, with "0 differ".

## What was decided

The reader's page says the place against the box the element is in. Two cases:

1. **A box that holds nothing else.** It has no size, no words, no paint, and everything in it
   is out of the layout: a wrapper around an icon. It is said as what it is to the eye, a layer
   over the box its content is placed against: out of the layout, held to all four sides. What
   is in it keeps the sides the styles state, since the two boxes are then the same one. The
   wrapper stands as high in the order as the highest thing in it.
2. **A box with a place and a size of its own.** It is said to hold what is in it, and the sides
   of the element are told against it, in the pixels the browser laid out. Along a pair where
   the two boxes end at the same places the sides stay as the styles state them.

Nothing is said where the box further up is outside the component, where the element is placed
against the window, or where the box it is in breaks over lines.

## What it costs

In the second case the sides are right at the width the component is read at, and do not say
which edge of the box further up the element keeps to at another width. The contract can be
changed by hand where that matters.

On a contract that exists the places come as conflicts ("have not agreed on it before"), settled
with `--prefer code`.
