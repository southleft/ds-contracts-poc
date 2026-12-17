# 0111: A grid's one column that is the box

Date: 2026-12-12. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the seventh real system. Not read by the owner yet.

## What was seen

The seventh system's Badge is a grid with one item, `justify-content: center`
and `width: fit-content`. Record 0027 reads a grid of one column only where the
column spans the box, and a column that `justify-content: center` packs in the
middle does not. So 35 of the Badge's 80 combinations, its plain look in every
size and color, read `can't compare` for direction, and their variants were
drawn with no auto layout: 160 wide, the words at the left edge. The report
said so under "Can't compare"; the set was wrong in most of what a person looks
at first.

A box that states `fit-content`, `max-content` or `min-content` for its width
is as wide as its one column. There is no room for the column to be packed in,
whatever `justify-content` says: the column is the box.

## The decision

A grid's one column (or one row) that is as large as what is in it spans the
box where the box states `fit-content`, `max-content` or `min-content` for its
width (for a row: its height). It is then read as 0027 reads any column that
spans its box.

## What it does not do

A box that only happens to be as wide as its column (an inline grid, a grid
that is an item of a row) is read as before: nothing it states says so, and
the reader does not measure it. A column of pixels in a box of another width
stays `can't compare`.

Contracts that exist: a grid of this kind had no direction in its contract,
and gets one. Its set has frames with no auto layout, and nothing gives a
frame one (0081): remove the set through the plugin and draw it again from a
contract made again.
