# 0354: An area no item takes

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`an area no item takes`. LeafyGreen's check box is a grid of named areas, `"label label" ". description"`: its second row is for a
description, which the component leaves out when it has none. 0328 leaves a row out of a 0148 grid's rows where it names no area
and is laid out at no height; this row names one, `description`, that nothing takes. So the grid kept a row of nothing, its
direction read can't compare, and every variant of the set was drawn with no auto layout.

## The decision

A row of such a grid whose areas no item takes counts as naming none, for 0328: laid out at no height, with no room between rows,
it is no row. Said beside 0328's line in `read` in `render.ts`.

## What it costs

One condition.
