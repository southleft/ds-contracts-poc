# 0105: A reversed row is a row with its items the other way round

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on the sixth system's Toggle after 0103 and 0104. Not read by the
owner yet.

## What was seen

The Toggle puts its switch after its label with `flex-direction: row-reverse`.
The tool read that as can't compare ("its direction is reversed"), wrote no
layout to those variants, and their frames stood in Figma with no auto layout:
the label lay over the switch in half the set, and the report said 152 values
differ. Figma has no reversed row. It has a row, and an order of layers, which
the contract has had a field for since 0015 (`z-order`).

## The decision

A flex box whose direction is `row-reverse` or `column-reverse` reads `row` or
`column`. Its parts in the flow stand the other way round in `z-order`, and
`justify-content` at the start reads the end, and at the end the start: reversed,
a box packs its items at the other end. A margin between two items is their gap
as in any row, read in the order they stand in.

## What it does to a contract that exists

`flex-direction`, `justify-content` and `z-order` of such a box were can't
compare or at rest in the contract and now have values in code. Where the box
has variants that are not reversed, the order of its layers differs between
variants, as it does in the browser.

## What it does not do

- A box written right to left (`direction: rtl`) is can't compare as before,
  reversed or not.
- Which part is painted over which follows the order they stand in. In code a
  reversed box still paints in the order written, which shows only where two
  items in the flow overlap (a margin under zero): then the wrong one is on top.
- `order` on an item, and `flex-wrap: wrap-reverse`, are not read.
- A new stylesheet says `row` and writes the elements in the order they stand
  in, not `row-reverse`.
