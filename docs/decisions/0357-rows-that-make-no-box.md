# 0357: Rows that make no box

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`no box, still gated`. 0148 reads a grid whose named areas are rows only for a new contract or one with a part for its `areas` box,
since a row of several areas becomes such a box and a contract that exists keeps its parts. LeafyGreen's check box is such a grid
whose rows make no box: one area across, and a row of areas no item takes. Its first reading, for the new contract, was right; every
run after it read the grid as can't compare, and the set was drawn with no auto layout.

## The decision

Where no row of the grid has an item in an area beside another area, no box is made, and the grid is read as 0148 has it for every
contract. Said in `areaRows` in `render.ts`.

## What it costs

A condition. A contract that exists, read as can't compare before, now reads the grid's direction: on a set drawn before it comes as
a conflict, settled with `--prefer code`.
