# 0280. An area beside rows of areas

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-15 ("Yes, 16,500"). The owner has not read it. This
record was written before any code for it.

## What was wrong

PatternFly's alert is a grid of named areas:

    "icon title       action"
    ".    description description"
    ".    actiongroup actiongroup"

Its first column has the icon in the first row and nothing under it; the other two columns
are rows of areas as 0148 reads them. 0148 takes only a grid whose every row is one area or
an area for each column, so the alert read no direction, and its set was drawn with no auto
layout: icon, title and description piled at the top left. A card or a list item with an
icon or a picture beside its lines is the same grid.

## Decision

**A grid whose first column is one area in its first row and `.` in every row under it, where
the other columns are rows of areas as 0148 reads them, is said by the reader's page as a grid
of one row: that area, and a box of the rest** (`besides` in the page of `render.ts`). The box
has the tag `areas`, as 0148's do, and is said as 0148 says such a grid: a column, where a row
with more than one item in it is a row of its own with those columns, and an item alone in its row stands in the column with no name. The grid's first track
stays; the rest takes the room that is left (`1fr`). Asked as 0141's box is: for a new contract,
or one with such a box. Any other grid of areas stays can't compare.

Found while trying it: a new contract is read more than once in the run that makes it, and
from the second reading on, the page was asked as for a contract that exists (its parts as the
first reading left them, at one point only its root). So a box, a field's words, a cut drawing or
a component in it was read the first time only, and the alert lost the box. A contract this run
has not written yet is new for every reading of the run (`anew` in `jobOf`).

## What it costs

About fifteen lines in the page and a row of the case table.
