# 0281. A clip that cuts the whole box away shows nothing

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-15 ("Yes, 16,500"). The owner has not read it. This
record was written before any code for it.

## What was wrong

PatternFly 6 hides words meant for a screen reader with `position: fixed`, `overflow: hidden`
and `clip-path: inset(50%)`, at their own size: the clip cuts the box from both sides to its
middle, and nothing is left. 0086 takes only an element a pixel wide and high at most, so the
alert's "Custom alert:" was read as words beside its title, and drawn so in every variant of
the set. The report named the clip as a shape Figma has no word for.

## Decision

**An element whose `clip-path` is an `inset` that meets itself across or down (top and bottom,
or left and right, adding up to its whole size or more) shows nothing** (one line beside 0122's
in `read` in the page of `render.ts`): out of the layout it is not displayed, as 0086's is; in
the flow it keeps its room and reads `opacity: 0`, as what `visibility` hides does. Any other
clip stays as it is read now.

## What it costs

Two lines in the page and a row of the case table.
