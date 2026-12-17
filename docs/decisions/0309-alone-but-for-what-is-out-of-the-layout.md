# 0309: Alone but for what is out of the layout

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Evergreen's Switch moves its knob by moving the box it stands in: `transform: translateX(16px)` on a flex box that is the
only thing in the layout of its track. Beside it the track has a box out of the layout (`position: absolute`) for its
check icon. 0138 places a moved element out of the layout, at the place it is seen at, only where it is the only thing in
its box, and the icon's box made it not alone: the move was named "not carried", and the set had the knob at the left
when on. The pictures said so (3 of 6 the same); the facts said 0 differ.

## The decision

Alone counts what is in the layout: an element out of it (`position: absolute` or `fixed`) beside the moved one does not
keep it in its flow (`shifted` in `render.ts`).

## Costs

One condition in `shifted`, and a row of the case table.
