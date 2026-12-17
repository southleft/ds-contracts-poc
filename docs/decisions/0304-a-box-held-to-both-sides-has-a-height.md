# 0304. A box held to both sides has a height of its own

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

An element alone in its box, moved from its place in the flow (a switch's knob), is said where the browser
shows it: out of the layout, at the place and the size it is seen at (0138). Only in a box with a height of
its own, since a box that hugs the element would move with it. Twilio Paste's switch holds its knob in a box
out of the layout, held to the top and the bottom of the track (`top: 0; bottom: 0`), with no height stated,
and moves the knob back by `translateX(-12px)` when it is on. The box's height read `auto`, so the knob
stayed in the flow, its move was can't compare (12 values), and the set drew it 12px to the right, half
out of the track and cut off. The picture check said 2 of 6 variants look different.

The place 0138 gives is the knob's border box, and its margins stayed besides: a margin in pixels is in the
side that places a part out of the layout (0101), so a knob with a margin would stand that much further.

## Decision

**A box out of the layout held to both its sides along a pair has a size of its own along it**, for 0138 as
for a stated size. **And what 0138 places has no margins**: the place it is given is where it is seen.

Paste's box states `height: 100%`, which counts already; what stopped the knob there was its margin box. Off, the
knob stands in the flow with 2px above it, so it has a margin box (0141), and an item has its margin box in every
mount that shows it (0272). On, 0138 placed it out of the layout, inside a box with no position: placed against an
element further up, can't compare. **That box has a position (`relative`) where what it holds is placed by 0138, and
the place is counted from where the box begins**, which is the start of the box the item is in.

## What it costs

A condition and four margins in `moved` (now `shifted`) in the page of `render.ts`, a position in `inBox`, two rows of the
case table and a test of a knob a prop moves.
