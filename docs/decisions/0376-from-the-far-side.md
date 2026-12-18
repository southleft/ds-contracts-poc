# 0376: From the far side

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`a side at 100% less a length, moved back its own size`. TDesign's switch puts its checked knob at `left: calc(100% - 2.5px)` and moves it
back by its own width (`translateX(-100%)`): its right edge stands 2.5px in from the right. The switch's width is the room its words leave,
so a percent of it read can't compare, the move was not carried, and the set had the knob at the left in every checked variant (flagged by
the pictures).

## The decision

An element out of the layout with one side at `100%`, or at `calc(100% - a)`, the other side `auto`, moved back along that side by exactly
its own size, stands at `a` from the other side, as 0307 reads one at `50%` moved back by half. The move is then part of where it stands.
Said beside 0307 in `inset` in `code-look.ts`.
