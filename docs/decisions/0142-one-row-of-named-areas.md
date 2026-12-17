# 0142. A grid of one row with named areas

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

**Status: decided and built, and not in `main`.** The source is at its cap of
11,000 lines, and this reading takes 6. It is on the branch
`one-row-of-named-areas`, seen in Figma and held by a test. Taking it into
`main` needs the owner's word on the cap. This record was written before any
code for it.

**In `main` since 2026-12-13.** The owner raised the line cap to 11,125 that day
("Yes, 11,125"), and this went in with the fourteen others that waited, on top of
`main`: `pnpm test` 768 of 768 with all of them.

## What was wrong

The thirteenth system's Alert (2026-12-13) is a grid of one row with four named
areas, `"icon body secondaryActions actions"`, over the columns `auto 1fr auto
auto`. Its mark stands in `icon`, its words in `body`, and nothing in the other
two. A grid with named areas is read as no row and no column ("its grid has
named areas, or an item that is placed by a line or a name"), so the set has no
auto layout: its mark, its title and its words lie on each other at the top
left of a box 48 high. The report says so under "Can't compare", and "0 differ"
is not reached: 28 values differ after every write.

Such a grid is a row in all but its words: one line of columns, each item in a
column of its own.

## Decision

**A grid whose named areas are one row, each name once, is read as a row where
every item stands in one area by its name and the items come in the order of
the areas.** Each item has the size its column gives it, as in a grid without
names: `auto` hugs, `1fr` fills, a number of pixels is that.

A column with nothing in it is left out, only where it takes no room: it is as
large as what is in it (`auto`), another column takes the room that is left
(`1fr`), and the grid has no gap between its columns. Any other empty column
keeps the grid can't compare, with the reason it has today for a track with no
item.

## What it does not do

Areas in more than one row, a name that spans columns, an item placed by a line
or left to the grid to place, items in another order than their areas, and
words of the box's own beside its items stay can't compare, by the name they
have today.

## What it does to a contract that exists

A contract whose grid was can't compare gets a direction, and sizes along it,
from code: on the thirteenth system's Alert that comes as changes in code that
a `sync --apply` writes, and its frames, drawn with no auto layout, are not
given one by a write (0081): the set has to be removed and drawn again.

## What was seen

The thirteenth system's Alert as a second set, removed through the plugin
after: "0 differ, 1,002 match", each of its four variants 400 by 36, the mark
at 13, 8 and the words at 41, 8, which are the browser's numbers. The picture
showed two more faults of that set, each with a record of its own: one mark
for every intent (0139), and no space between the title and the words (0143).
With those the set is right.

Checks: one new test in core (it failed first); `pnpm test` 761 of 761 on the
branch; status in the thirteen older folders the same bytes as with `main`'s
build, and on the thirteenth system's own contract the changes this record
says.
