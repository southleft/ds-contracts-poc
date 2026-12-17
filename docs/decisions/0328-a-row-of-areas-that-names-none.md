# 0328: A row of areas that names none

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Spectrum's inline alert is a grid of named areas: a row of the heading and the icon, a row of the content, and a third
row of dots (`". ."`) that names no area. Its neutral option keeps the two rows of areas and drops the icon's column.
0148 reads such a grid as a column of its rows, but it took away only the areas and the columns: the rows stayed
three, one of them holding nothing. Core then reads "its grid has a track with no item in it", and the grid had no
direction. Figma drew the heading, the icon and the text in one row, and only the pictures said so (0 of 5).

## The decision

Where 0148 reads a grid, a row of its template that names no area (all dots, or past the last row of areas) and is laid
out at no height is left out of `grid-template-rows`, where the grid has no room between its rows (`render.ts`, beside
the line that clears the areas). With room between rows such a row still moves what is under it, and stays.

## Costs

One line in the page and two rows of the case table.
