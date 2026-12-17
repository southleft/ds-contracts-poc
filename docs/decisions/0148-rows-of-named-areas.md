# 0148. A grid of several rows with named areas

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

**Status: decided and built, and not in `main`.** The source is at its cap of
11,000 lines, and this takes 17 lines. It is on the branch
`rows-of-named-areas`, on top of the eleven fixes that wait, since it needs two
of them (0141 and 0142): counted, tested and seen in Figma. Taking it into
`main` needs the owner's word on the cap. This record was written before any
code for it.

**In `main` since 2026-12-13.** The owner raised the line cap to 11,125 that day
("Yes, 11,125"), and this went in with the fourteen others that waited, on top of
`main`: `pnpm test` 768 of 768 with all of them.

## What was wrong

The fourteenth system's Meter (2026-12-13) is a grid of two rows: a label and
a value in the first, a bar across the second.

```css
grid-template-areas: "label value" "bar bar";
grid-template-columns: 1fr auto;
```

A grid is read where its items stand in one row or one column, and with 0142
(on a branch) where its named areas are one row. This one has two rows, so its
direction read can't compare, the set was drawn with no auto layout and its
parts on each other, and it differed after its own write: "24 differ".

## Decision

**A grid whose named areas are rows, each row either one area across every
column or an area for each column, is read as a column of those rows. A row of
several areas is a box of its own, which is no element of the page, as the
box of 0141 is: a grid of one row with those areas, which 0142 reads.**

- Each item of the grid stands in one area, by its name, and each area has at
  most one item. The grid has no words of its own and nothing a stylesheet
  draws in it, and every item is in its flow.
- No area spans rows, and in a row of several areas each name stands once.
- The grid is then said as a grid of one column, with its rows and its gap
  between rows as they are. An item whose area is a whole row stands in it
  directly, as wide as the grid lets it.
- A row of several areas is a box with the grid's columns, the gap between
  columns, and those areas. It is as large as its items together. The items
  come in the order of the areas, whatever their order in the markup.
- As for 0141, the box is given for a new contract, and for one that has a
  part for such a box. A contract that exists has none, and reads as before.
- Core changes by nothing but the name of the box in the line that asks
  whether a contract has one.

## What it does not do

- An area over two rows (a mark beside two lines of text) is not read: it is
  no column of rows. It stays can't compare, with the line it has.
- A row where one area spans some columns and not all (`"a a b"`) is not read.
- Items placed by lines, or more than one in an area, are not read.
- The tracks of the rows stay what the grid states; a row of several areas
  has rows of its own only as large as what is in them.

## What it does to a contract that exists

Nothing, until it is made again: its parts stand directly under the grid, and
the box is given only to a contract that has a part for it or is new. The
Meter's set in the beta file is as before, and still wrong.

## What was seen with it (2026-12-13, on the branch)

- **The lines: 17**, all in the page of `render.ts`: `areaRows`, which says
  whether a grid is such a column of rows; three lines in `read` that say the
  grid as one column and take the name off an item whose area is a whole row;
  `rowBox` in `walk` for the box; and one line that gives the box the gap as a
  token. `sync.ts` asks for the box by its name in a line it had.
  `pnpm size` on the branch: 11,115 (the eleven were 11,098).
- **The case table:** three rows. M148, the Meter's grid: the grid reads a
  column with a gap of 4px, the box a row with a gap of 4px that fills, the
  label fills, the value hugs, the bar fills and is 10px high, and there is no
  second bar. M148b, the same with the items in another order in the markup:
  the same parts in the order of the areas. M148c, an area over two rows: not
  read, with the line it had. The first two failed before the code.
- **A fault of the first build, found by drawing it:** a row that is one area
  across two columns named its item twice, and the set had two bars with "0
  differ". The table had not held that; M148 does now (`!div-2.width`).
- **The fourteenth system's Meter:** a column 250 wide and 35 high, the label
  at the left of its row and the value at the right, the bar under them: where
  the browser has them (seen, as a second set beside the browser, removed
  after). "0 differ, 443 match, 1 can't compare"; in `main` the set has no auto
  layout and reads "24 differ". The track's ring was missing: that is 0149.
- **Every other folder:** status in all fifteen folders reads the same bytes
  with this build as with the build of the eleven it stands on: no contract
  that exists has such a box, so none is read this way.
- **Checks:** typecheck clean, `pnpm test` 763 of 763 on the branch.
