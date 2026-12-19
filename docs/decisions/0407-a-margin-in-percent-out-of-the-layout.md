# 0407: A margin in percent out of the layout

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`a knob that does not move`. Visa's Nova switch places its knob out of the layout with no side stated and moves it with
`margin-inline-start: calc(100% - 20px)` when it is on. 0101 carries a margin in pixels of such a part in the side that places it; a
margin in percent was "not carried", and every variant that is on had its knob at the start of its track.

## The decision

A margin of an element out of the layout in a box with a position of its own, stated in percent or as a `calc` with a percent and pixels,
is the pixels it comes to: a percent of the width of that box inside its border, as CSS has it (the line after 0103's in `read` in
`render.ts`). 0101 then carries it. Nothing in core knows it.
