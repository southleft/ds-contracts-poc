# 0187. The way back from the middle is told by the middle alone

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`no way back`. A part held to the middle is written as half of its box in and half of its own size
back, one `translate` for both directions (0042). Where the other direction's side was not the same
in all of a rule's combinations, no `translate` was written. The arrow of the kit's tooltip stands in
the middle from left to right, 4px under the box at one option and 4px over it at another. Its `top`
is `auto` at the one and `-4px` at the other, so the two differ, no way back was written, and the
proof took `left: 50%` out.

## What was decided

What counts is whether the other side is the middle or not. Two sides that differ and are neither the
middle have the same way back: none in that direction.
