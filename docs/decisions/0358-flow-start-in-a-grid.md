# 0358: flow-start in a grid

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`flow-start in a grid`. Chrome answers `flow-start` and `flow-end` for `flex-start` and `flex-end`; the reading of a flex box knows
it (`PLACED`), the reading of a grid's one track did not. LeafyGreen's check box packs its grid with `justify-content: flex-start`,
and its direction read "its one column does not span the box".

## The decision

A grid's packing word `flow-start` or `flow-end` is the start or the end, as `flex-start` and `flex-end` are. One line in `lane`.

## What it costs

Nothing.
