# 0182. A grid of rows and columns is a grid in Figma

- **Date:** 2026-12-13
- **Decided by:** the agent, on the owner's word of that day ("address the limitations that we
  know that users are going to expect")
- **Status:** decided

## What is wrong

`cells`. A grid with more than one row and more than one column (tiles, a form in two columns)
read can't compare for its direction, and its set had no auto layout: the items lay on one
another. A grid a designer drew read can't compare too.

## What was decided

One more field of a box, `grid-template-columns`: its columns, each `1fr` (or another number of
shares), `auto` or pixels. At rest `none`, and then unsaid. Where it is said:

- The items fill the cells in their order, a row at a time, and each row is as high as what is in
  it. The direction is `row`, `gap` is the room between two columns and `row-gap` the room between
  two rows ([0176](0176-a-row-that-wraps.md)).
- In Figma the frame is a grid, with rows that are added as needed and items in the order of the
  layers. A grid a designer placed by hand is read the same way where each item stands in the next
  cell.
- An item fills its cell, or is as large as what is in it and stands at the cell's start.

A grid whose items all stand in one row or one column is read as a row or a column, as before.

## What stays can't compare, with the reason

Rows with a size of their own; an item that spans cells or is placed by a line, a name or an
order; columns filled from the top down; columns whose number follows the width
(`repeat(auto-fill, …)`); items placed anywhere else in their cell than at its start.
