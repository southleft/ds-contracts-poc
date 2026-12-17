# 0270. A box that stands at its least size is that size

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-15 ("Yes, 16,500", for the faults that systems read
cold turn up). The owner has not read it. This record was written before any code for it.

## What was wrong

Blueprint's switch moves its knob with `left: calc(2px + 100% - 1em)` when it is on. A
side in percent, or worked out from one, is the pixels the browser gave where the box it
is a percent of has its size set in pixels (0107, 0155). The switch's track has
`width: auto` and `min-width: 1.75em`: it is as wide as its least width. So the side was
"its left is calc(100% - 14px)", can't compare; the draw gave the contract Figma's 0px
there, and the set had the knob at the left whether the switch was on or off, with "0
differ".

## Decision

**A box with no size stated along a side, a least size in pixels there (the browser gives
`em` as pixels), and laid out at that least size, has its size set in pixels** for 0107
(`set` in `read` in `render.ts`). A percent of it is the pixels the browser gave.

## What it costs

One condition in `set`, and a row of the case table.
