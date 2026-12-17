# 0211. Where two words are as true

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

A kit's table row hugs its height, and all six cells fill it. In code that is so too, and the report said
`change height of cell-1 from own to fill`: the reader says of such a cell that it has its own height,
because a Figma frame whose every layer fills has its height from nothing (0146). And its sixth cell lies
wholly outside the row, which clips it: the reader says it is not displayed (0104), the designer's layer
is there and shown.

Both readings are right for a set that is drawn from code. Neither is the only true one, and a contract
that came from Figma says the other.

## What was decided

- Where code's look can be said in two ways, the reader keeps both. The contract's word stands where it
  is one of them. Where the contract has no word, code says the first, as before.
- Four cases have a second word:
  - The order of a box in a combination where one of its parts is not there. That part stands under
    everything out of the layout, or as well by the one before it.
  - A part that fills a box that hugs, with nothing beside it that gives the box a size, is also "fill".
  - What is not displayed only because a box clips all of it is also "shown".
  - A box with nothing in it, whose size no one states, has the size it is laid out at (0097), and is also
    "hug". A contract made from Figma says that where what is in the box has no part.
