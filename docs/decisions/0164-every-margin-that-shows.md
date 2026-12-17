# 0164. Every margin that shows is carried

- **Date:** 2026-12-13
- **Decided by:** the agent, on the owner's word that coverage is to be total
  ("I want this page to be irrelevant")
- **Status:** built on 2026-12-13, after the owner raised the line cap to 15,000

## What is wrong

`margin-between-uneven-items`, `margin-at-the-end-of-a-row` and
`margin-under-zero-at-an-edge`. The picture check's first run put margins behind more wrong
sets than any other cause. The reports name them under "Not carried" and the
sets say "0 differ":

| Set | The margin | What it does in Figma |
| --- | --- | --- |
| the second system's text area and number input | 8px under the label, 4px above the helper text | the field stands 8px too high |
| its notification | 13px on the words, 14px on the icon, 4px after the title | the icon stands in the corner |
| Mantine's text input | 5px on the field's box | the field touches the description |
| daisyUI's input | -12px on the label, the first item of a padded row | the label stands about 14px too far right |
| Braid's alert | -16px on a box that fills | the words stand 16px too far right |

A margin is carried today as the gap of its box (0009), where every pair of
items has the same one, and above and under an item of a row, as the padding of
a box around it (0141).

## What was decided

**The box of 0141 is given to every item whose margin shows and is not the gap
of its box**, in a row, in a column and in a block's flow.

- **Where the margins between a box's items are all the same** nothing changes:
  they are the gap.
- **Where they are not**, each item with a margin stands in a box that has the
  margin as its padding, and the gap is what the box itself states, or none.
  The whole space before an item is the padding of that item's box, also where
  it is the margin of the item before it: one frame for each space, and not two.
  In a block's flow it is the space the browser laid out, margins that fall
  together and all.
- **A margin at the start or the end** of a row or a column is that box's
  padding too, where the parent does not let it through.
- **A margin under zero at an edge** is taken from the parent's padding on that
  side, where the padding is as large. Across a column that is done where every
  item has the same one. It makes no box, so it is read for every contract, and
  one that exists gets it as a conflict, settled with `--prefer code`. Where the
  padding is smaller, the margin is not carried, as before.
- As in 0141, an item has its box in every mount once it has one in any, only a
  contract with no parts yet gets such boxes, and one that has parts reads as
  it did.
- **A margin of `auto`** stays as it is read now, and so does a component's own
  outer margin, which no set shows.

## How it is held

A row of the case table for each line of the table above, with its
`margin` line gone from "Not carried", and each of those sets drawn again and held by
the pictures (0162): the set has to look like its component in every variant.
What is left wrong in a set for another reason (words a field shows) is counted
apart.

## What it does not do

- A row that wraps, a grid, and a box that has words of its own beside its items
  read as before.
- A space under zero between items that are not spaced evenly is not carried.
- A padding lowered for a margin under zero has no token: one for the padding and
  one for the margin give none for what is left.
- A contract that has parts and none of these boxes keeps the parts it has. Its
  margins stay under "Not carried" until it is made again.
