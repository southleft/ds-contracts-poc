# 0315: A side at the far end

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

rsuite's Toggle puts its knob at the far end when on with `left: 100%` and a margin under zero that takes it back
(`margin-left: -16px`), in a track whose width is set in pixels. 0107 makes a percent of such a box the pixels the browser
gave, but kept `100%` as stated for every field, which is right for a size (it fills) and not for a side: the knob's `left`
read can't compare and its margin was not carried.

## The decision

A side (`left`, `right`, `top`, `bottom`) at `100%` of a box set in pixels is those pixels, as any other percent of it.
`100%` stays as stated for a width or a height. The margin then counts where the side places the element (0101).

## Costs

A few words in the line for 0107 in `read` in `render.ts`, and a row of the case table.
