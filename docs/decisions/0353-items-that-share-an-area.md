# 0353: Items that share an area

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`shared cell by name`. LeafyGreen's check box is a label laid out as a grid of named areas, `"check text"`, with an 8px gap. The
drawn box and a ripple behind it both take the area `check`; the ripple is scaled to nothing until the box is checked. 0325 stands
such a second item out of the layout, but only in a grid placed by line numbers, and only where nothing in the grid is out of the
layout already: the check box's own hidden input is. So the ripple stood in the row beside the box: unchecked, the set had the label
against the box; checked, 14px further than the browser has it.

## The decision

0325 holds also where items share an area by its name. And it holds where something in the grid is out of the layout already, as
long as the position it gives the grid moves none of it: the page tries it and puts everything back where anything moved. Said in
`lineAreas` in `render.ts`.

## What it costs

A few lines in the page and a row of the case table.
